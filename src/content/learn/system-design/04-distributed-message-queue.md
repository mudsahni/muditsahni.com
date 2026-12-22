---
title: Distributed Message Queue
group: 2
---

*“Design something like Kafka. Producers send messages, consumers read them, and we don’t want to lose any.”*

## Understand the problem

*What is the unknown?* Something that stands between two systems so that they needn’t be awake, fast or healthy at the same time.

*What’s the condition?* Ask.

- Does each message go to one reader or to several? “Send this email” wants one. “An order was placed” may interest five teams.
- Does order matter? All messages, or only those about the same customer?
- What does “not lose any” mean? Survive a crashed process, a dead machine, a flooded building?
- Can a message arrive twice?
- How long do we keep them?

> A payment message is delivered, the consumer charges the card, and then crashes before saying “done”. What should the queue do? What are your options?

Send it again, and risk charging twice. Or don’t, and risk that it was never charged. There’s no third option from where the queue is standing, because it can’t tell the two cases apart. Remember this one, it returns in several designs.

Numbers: a million messages a second, 1 KB each. That’s 1 GB a second coming in, and with three copies, 3 GB a second being written. A week of it is 600 TB, or 1.8 PB with copies. So this system is mostly about disks.

## Devise a plan

*Do you know a related problem?* The word “queue” suggests a list from which you take things. That idea leads to trouble. If a message is removed when it’s read, five teams can’t all read it. And the queue has to track the state of each message separately.

Think of a diary. You write at the end. You never go back to change anything. Anybody can read it, each at their own pace, each with their own bookmark. Reading doesn’t alter the diary.

> With a diary and bookmarks, what does the system need to remember about each reader?

One number, the page they’re on. A million messages waiting? Still one number. And if a reader discovers a bug in their code, they move the bookmark back and read again. Try that with a queue that deletes.

Writing at the end is also what disks do best. Kafka’s [design notes](https://kafka.apache.org/41/design/design/) put the gap between sequential and random writing at a factor of several thousand on the hard disks they measured. So a “slow” disk used politely is extremely fast.

**One diary isn’t enough for 1 GB a second.** So have many, and call each a partition. Now you’ve lost something: there’s no overall order any more, only an order within each partition. Do we need more? Usually just “events for the same order arrive in order”. So choose the partition by hashing the order number. What must stay in sequence goes in the same diary.

**A diary can burn.** Keep three copies on three machines. One is the leader and takes all writes. The others copy from it.

## Carry it out

```flow
Producer -(hash of key)-> Leader, partition 7 -> Follower
Leader, partition 7 -> Follower
Leader, partition 7 -(I want from 5012)-> Consumer group: billing
Leader, partition 7 -(I want from 88)-> Consumer group: search
```

Everything a partition does fits in a few lines:

```python
class Partition:
    def __init__(self):
        self.diary = []
        self.bookmarks = {}

    def append(self, message):
        self.diary.append(message)
        return len(self.diary) - 1

    def read(self, group, limit=100):
        start = self.bookmarks.get(group, 0)
        return start, self.diary[start:start + limit]

    def commit(self, group, next_offset):
        self.bookmarks[group] = next_offset
```

Look at where `commit` sits. It’s separate from `read`, and the consumer decides when to call it. Commit *after* doing the work, and a crash means doing some of it twice. Commit *before*, and a crash means some never gets done. Those are “at least once” and “at most once”, and the entire difference is the order of two lines in the consumer.

**Consumers pull.** They ask for messages when they’re ready. If we pushed, one slow consumer would drown. This way it only falls behind, which you can see and measure.

**When is a write safe?** The leader keeps a list of followers that are up to date. If the producer asks for full safety, the leader says “got it” only when everyone on that list has the message. There’s a catch. If all the followers have fallen off the list, “everyone” is the leader alone. So insist on at least two: three copies, a minimum of two in sync. Now you can lose any one machine without losing a message or stopping. Lose two, and it refuses to write, which is better than a promise it can’t keep.

**Within a group**, each partition is read by one consumer. So the number of partitions is the limit on how many can work in parallel. Choose generously at the start, because changing the number later changes which key goes where, and your ordering has a seam in it.

## Look back

- **The leader dies.** One of the up-to-date followers takes over. If none is up to date, you wait or accept a loss. Choose in advance. At three in the morning you’ll choose badly.
- **The producer sends, hears nothing, sends again.** Give each producer an id and number its messages, and the leader can drop the repeat.
- **A consumer keeps crashing on one bad message.** It retries for ever, and everything behind it waits. After a few attempts put it aside in a separate place, raise an alarm and go on.
- **One customer makes half the traffic.** One partition boils while the others are idle. Add something to that customer’s key to spread it, and give up strict order for them alone.

*What about exactly once?* Inside the system you can get it, by saving the results and the bookmark together in one transaction. The moment you call the outside world, you’re back to the payment question. The usual answer is: deliver at least once, and make doing it twice harmless.

**At ten times the load?** More partitions and more machines. What hurts first is moving data when you add them, since each new machine has terabytes to copy. Moving older pages of the diary to cheap object storage helps a lot, because then only the recent ones have to move.

**Moving to it?** Have producers write to both. Move consumers one group at a time, each with its own bookmark. The old one goes when its last reader has gone.

**What does it cost?** 1.8 PB of disk is most of it, so ask whether every topic needs a week. Compress in batches. And the network: every byte in goes out to two followers and to each group of consumers.

*What do you keep?* The diary. Once you see a list of facts that’s only ever added to, with readers who keep their own place, you’ll find it inside databases, version control and bank accounts.
