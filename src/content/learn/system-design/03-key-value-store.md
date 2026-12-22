---
title: Key-Value Store
group: 2
---

*“Design a distributed key-value store. Two operations: `put(key, value)` and `get(key)`. It should hold more than one machine can, and keep working when machines die.”*

## Understand the problem

*What’s given?* An interface you could teach a child. *What is the condition?* “More than one machine” and “machines die”. All the difficulty is in those two phrases.

Questions to ask:

- How big are the values? A few kilobytes is one kind of system, and videos are another.
- After a `put`, must every `get` see the new value at once? Or is a short delay all right?
- If part of the network is cut off, should we refuse to answer or give an answer that may be old?
- Do we ever need ranges, such as “all keys starting with user42”?

> The third question has no comfortable answer. Think of a shopping basket and of a bank balance. Would you choose the same for both?

For the basket, take the write and sort it out later. A customer who can’t add shoes is a lost sale. For the balance, refusing is better than being wrong. This is what people mean by the CAP theorem: *while* the network is broken, you choose between answering and being right. The rest of the time, you’re choosing between fast and right, and that comes up far more often.

Let’s say small values, 10 TB in total, 100,000 operations a second, and we’d rather stay available. That’s the choice Amazon made in the [Dynamo paper](https://allthingsdistributed.com/2007/10/amazons_dynamo.html), and most of what follows comes from there.

## Devise a plan

*Solve a part first.* One machine, forget failure. It’s a dictionary plus a log on disk, so that you can rebuild it after a crash. Good. Now bring back the conditions, one at a time.

**It doesn’t fit on one machine.** Split the keys. Obvious plan: hash the key, take the remainder after dividing by the number of machines. With 10 machines, key number 57 goes to machine 7.

> Now add an eleventh machine. What fraction of the keys changes place?

About ten in eleven. You’ve added one machine to help out, and the first thing it does is make nearly all your data move house.

So put the machines on a circle, like numbers on a clock. Hash each key to a point on it too, and let it belong to the next machine clockwise. When a new machine arrives, it takes over one slice from its neighbour. Everyone else is left in peace. That’s consistent hashing. To even out the slices, give each machine many small places on the circle, not one big one. When a machine dies, its load is then shared by many others and doesn’t fall on one unlucky neighbour.

**Machines die.** Keep three copies: on the next machine clockwise and the two after that. Skip places belonging to machines you’ve already chosen, or your three copies could all be on one computer.

**The copies may disagree.** Say a write waits for W of the three to confirm, and a read asks R of them.

> With three copies, W = 2 and R = 2, why must a read meet at least one copy with the latest write?

Two and two is four, and there are only three. So the two groups must overlap. R + W > N. Pigeonholes again. Turn the dials and you get different systems: W = 1 is quick and risky, R = 1 with W = 3 is great for reading, and a single dead machine stops all writing.

## Carry it out

```flow
Client -> Coordinator (any node) -> Copy A
Coordinator -> Copy B
Coordinator -> Copy C
```

The circle, small enough to hold in your head:

```python
from bisect import bisect
from hashlib import md5

def spot(text):
    return int(md5(text.encode()).hexdigest(), 16)

class Ring:
    def __init__(self, machines, places=100):
        self.places = sorted((spot(f"{m}#{i}"), m) for m in machines for i in range(places))
        self.count = len(set(machines))

    def owners(self, key, copies=3):
        found = []
        i = bisect(self.places, (spot(key),))
        while len(found) < min(copies, self.count):
            machine = self.places[i % len(self.places)][1]
            if machine not in found:
                found.append(machine)
            i += 1
        return found
```

The `if machine not in found` is the “skip places of machines you’ve already chosen” rule. Leave it out, and everything passes your tests until the day a disk fails.

**On each machine**, a write goes to a log on disk, then to a sorted table in memory. When the table is full, write it out as a sorted file and start a new one. Writes are therefore always added at the end, which disks love. Reads check memory and then the files, from newest to oldest. A small filter for each file says “definitely not here” or “perhaps”, which saves most of the pointless looking. In the background, files get merged. You’ve written that merge: it’s Merge K Sorted Lists.

**When two people write the same key at the same time**, on different sides of a broken network, somebody must decide. *Last write wins* is simple and quietly throws one of them away. *Version vectors* notice that neither write knew about the other, keep both, and let the application merge them. For a basket, the merge is a union. Say which you’d take. For most things I’d take last-write-wins and admit what it loses.

## Look back

*Can you check it?* Kill things.

- **A machine is away for ten minutes.** A neighbour takes its writes with a note saying “these are for B”, and hands them over when B returns.
- **A machine is gone for good.** Its slices are copied from the remaining two copies. Because we scattered its places, many machines share the copying.
- **Copies drift apart without anybody noticing.** Compare them in the background. Hash ranges of keys, then hashes of hashes, so that two machines can find one difference among millions by comparing a few numbers. And whenever a read sees an old copy, repair it on the spot.
- **One key is suddenly famous.** Splitting doesn’t help, since a single key can’t be split. Cache it in front, or make copies under several names.

**At ten times the size?** Add machines, one by one. That’s the thing it was built for.

**Moving to it?** Write to both the old and the new. Copy the old data over in the background. Compare answers on a sample of real reads. Move the reads when they agree. Keep the old one until you’re bored of nothing going wrong. You’ll use this same recipe in every migration question.

**What does it cost?** Three copies of 10 TB, with room to breathe, is 40 to 50 TB of disk. And you pay in a second currency: every developer who uses it must understand that a read can be a bit old. Mention that one. It’s real, and it never appears on the invoice.
