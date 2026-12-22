---
title: Ad Click Aggregation
group: 5
---

*“Advertisers pay per click. Design a system that counts clicks for each ad, minute by minute, and shows the totals on a dashboard. The bill is based on the same numbers.”*

## Understand the problem

*What is the unknown?* A count per ad per minute. It sounds like `x += 1`.

*What’s the condition?* The last sentence of the question. These numbers become invoices. Too low, and you lose money. Too high, and you’re charging for clicks that never happened, which has a less friendly name.

Ask:

- How fresh must the dashboard be? A minute or two is typical.
- And the bill? Monthly, probably. So the two have different deadlines, and that’s a gift.
- What counts as a click? Do we filter out bots, or people hammering the button?
- How late can a click arrive?
- By what else do they want to split it? Country? Device?

> The dashboard wants to be fast. The bill wants to be right. Do they have to come from the same calculation?

Keep that thought.

Numbers: 1 billion clicks a day is about 12,000 a second, 50,000 at peak. A click is perhaps 200 bytes, so 200 GB a day. That’s not huge. This problem is about being *correct*, and the size is a side show.

## Devise a plan

*Simplest plan:* every click runs `UPDATE counts SET n = n + 1 WHERE ad = … AND minute = …`. For a small site, that’s right. Here, a popular ad has thousands of clicks a second all queuing for one row.

Next: save raw clicks and count them when somebody asks. Always right. And always slow, since every look at the dashboard counts a billion things.

So count as they flow past, and store the totals per minute. Now three enemies turn up.

**Repeats.** Networks retry. The same click arrives twice.

**Latecomers.** It happened at 12:00:59 and gets here at 12:02:10. Which minute should it count for? The one when it happened. So when can you call 12:00 finished?

**Crashes.** The counter is at 5,017 in memory, and the machine dies.

> Take the last one. You restart and read the clicks again from your bookmark. What must be true about the bookmark and the 5,017 for the total to be right?

They have to belong together. If the bookmark is ahead of the count, clicks are lost. If it’s behind, clicks are counted twice. So *save the count and the bookmark at the same moment, as one thing.* After a crash, go back to the last saved pair and carry on as if nothing had happened. That’s the honest meaning of “exactly once”. Events may well be processed twice. Their *effect* is counted once.

## Carry it out

```flow
Click -> Click service -(click id)-> Log (Kafka)
Log (Kafka) -> Stream job (Flink): dedupe, count per minute -> Totals store -> Dashboard
Log (Kafka) -> Raw clicks, kept for months -> Nightly recount -> Billing
Nightly recount -(corrects)-> Totals store
```

**The click service** gives an id to the ad when it’s *shown*, signed so that nobody can invent one. The click brings it back. The same id twice is a repeat. An id we never issued is a fake. Log it, then redirect the person right away.

**The stream job** splits the clicks by ad, drops ids it’s already seen in the last few minutes, and counts. It moves through time with a *watermark*, which is a promise: “I don’t expect anything from before 12:01 any more”. When the watermark passes the end of a minute, that minute is written out.

Here’s the save-together idea, without any framework:

```python
import copy

class ClickCounter:
    def __init__(self):
        self.state = {"offset": 0, "seen": set(), "totals": {}}
        self.saved = copy.deepcopy(self.state)

    def process(self, log, upto):
        s = self.state
        for click_id, ad, minute in log[s["offset"]:upto]:
            if click_id not in s["seen"]:
                s["seen"].add(click_id)
                s["totals"][ad, minute] = s["totals"].get((ad, minute), 0) + 1
            s["offset"] += 1

    def checkpoint(self):
        self.saved = copy.deepcopy(self.state)

    def crash(self):
        self.state = copy.deepcopy(self.saved)
```

Crash it anywhere you like. The bookmark, the ids and the totals go back together, so the replay lands in exactly the same place.

**Writing the totals out** is the last gap. Suppose that we write to the database, then crash before the checkpoint. After the restart we write again. If a write says “add 40”, we’ve just added 80. If it says “the total for ad 7 at 12:00 *is* 5,017”, writing it twice changes nothing. Set, don’t add. Where that isn’t possible, use a sink that commits together with the checkpoint, which [Flink’s two-phase commit](https://flink.apache.org/2018/02/28/an-overview-of-end-to-end-exactly-once-processing-in-apache-flink-with-apache-kafka-too/) does. The price is that results appear only once per checkpoint.

**The popular ad.** Splitting by ad sends all of one ad’s clicks to one worker. During a cup final that worker melts. So split the hot ones further, ad 7 into 7-a, 7-b, 7-c, count each separately, then add the parts in a second small step. Counting can be done in pieces. Always check that before you try this: totals can be added, and an average can’t, unless you carry its sum and count.

## Look back

*Can you check the result? Can you derive it differently?* Pólya’s questions, and here they’re part of the architecture. Every night, count the raw clicks again with a plain batch job. No watermarks, no hurry, late arrivals included. Compare. Where the two differ, the recount wins and the invoice uses it.

So the dashboard may be nearly right, soon. The bill is right, tomorrow. You didn’t have to build one thing that was both.

- **The stream job falls behind.** The log keeps everything for days. The dashboard should say “data up to 12:04” and not pretend.
- **A click arrives after its minute has closed.** Either correct the total, or leave it to the night. Decide which, and tell the advertisers.
- **Fraud is found a week later.** Remove those clicks from the raw set, recount, issue a credit. Another reason to keep the raw ones.

**At ten times the load?** More partitions, more workers. The remembered ids are the biggest state, so shorten the time you keep them and let the nightly job catch what slips through.

**Moving to it?** Run it silently next to the old billing for a full billing month. Every difference must have an explanation before a single invoice depends on it.

**What does it cost?** Months of raw clicks: 200 GB a day is about 6 TB a month, less when compressed. It’s cheap insurance. What’s expensive is the row per ad, per minute, per country, per device. Multiply those out before you agree to one more dimension. After a few weeks, roll minutes up into hours.
