---
title: Event Ingestion and Analytics Pipeline
group: 3
---

*“Our apps and websites send events: page viewed, button pressed, booking made. Design the system that collects them and lets analysts ask questions about them.”*

## Understand the problem

*What is the unknown?* A road from a phone in somebody’s hand to a chart on somebody’s screen.

*What is the condition?* Find out who’s at the end of the road, because they decide everything.

- Who uses the data, and how fresh must it be? A fraud check wants seconds. A weekly report is happy with yesterday.
- Is some loss all right? Losing 0.1% of page views is a rounding error. Losing 0.1% of bookings is a meeting with the finance department.
- Who decides what an event looks like? What happens when they change their mind?
- Is there personal data in it? Can someone ask to be forgotten?

> Before going on, guess which of those four causes the most trouble in real life.

The third. Machines that die are replaced automatically. A team that renames `price` to `amount` on a Friday isn’t.

Numbers: 50 million people a day, 100 events each, 1 KB per event. That’s 5 billion events and 5 TB a day, 60,000 a second on average, and perhaps 200,000 at the peak.

## Devise a plan

*Solve a simpler problem.* The app writes straight into the analysts’ database. It works for a demo. Now imagine what breaks it: a slow query blocks the incoming events, a spike in traffic blocks the queries, and when the database is down for maintenance the events are simply gone.

The two ends live at different speeds. So put something in between that takes anything quickly and lets each reader go at its own pace. It’s the diary from the previous problem.

That splits the road into three parts, each with one job.

1. **Collect.** Accept the event, make it safe, say thanks. Do as little as possible.
2. **Process.** Check, clean, enrich, sort into the right places.
3. **Serve.** Store it in shapes that people can ask questions of.

> Where should bad events be rejected, at the front door or later on?

There’s a pull both ways. Reject at the door, and the sender finds out at once. But a mistake in your rules throws away good data that you’ll never see again. My answer: at the door, check only that it’s readable and that we know its type. Check everything else afterwards, and put failures in a separate place where they can be repaired and replayed.

And keep the raw events, exactly as they arrived, cheaply and for a long time. One day you’ll find a bug in step two that’s been there since March. If you’ve got the raw events, you fix it and run them again. If you haven’t, you write an apology.

## Carry it out

```flow
App SDK -(batches)-> Collector -> Log (Kafka)
Log (Kafka) -> Stream processor -> Real-time store -> Live dashboards
Log (Kafka) -> Raw files (object storage) -> Batch jobs -> Warehouse tables -> Analysts
Stream processor -(failed checks)-> Quarantine -(fix, replay)-> Log (Kafka)
```

**In the app**, write events to the phone’s own storage first, then send them in batches, and delete them only when the server has confirmed. People go into tunnels. Phones run out of battery. Give each event a unique id *when it’s created*, because the app will certainly send some of them twice.

**The collector** checks the basics, puts the batch in the log, waits for the log to say it’s safe, then answers. It has no database and no opinions. That’s why it stays up.

**Two clocks.** An event has the time it happened and the time we received it. A phone that’s been in a tunnel sends its 9:00 events at 11:00. Count by the time it happened, or your charts show a lunch rush that never was. Keep both, since phones’ clocks can be wrong by years.

Removing repeats and handling late events meet in one small piece of logic:

```python
class HourlyCounts:
    def __init__(self, patience=2):
        self.patience = patience
        self.seen = {}
        self.latest = 0
        self.closed = {}

    def add(self, event_id, hour):
        self.latest = max(self.latest, hour)
        if hour < self.latest - self.patience:
            return "late"
        self.seen.setdefault(hour, set()).add(event_id)
        for old in [h for h in self.seen if h < self.latest - self.patience]:
            self.closed[old] = len(self.seen.pop(old))
        return "counted"
```

It keeps an hour open for a while, so that latecomers can still join. Then it closes it and forgets the ids. Otherwise it’d have to remember every id for ever. `patience` is a business decision dressed up as a number: longer is more complete, shorter is fresher and uses less memory. Whatever arrives after closing goes to the raw files, and the nightly batch puts it right.

**Agree on the shape of events.** Keep a registry with a definition for each type. Adding an optional field is fine. Renaming or removing one is refused, automatically, when the developer makes the change and not when the dashboards go blank. Each event type has an owner with a name.

## Look back

- **The log is unreachable.** Collectors spill to local disk for a few minutes. After that they say no, and the phones hold on to their events and try later. The phones are your last buffer, and there are 50 million of them.
- **The processor has a bug.** Move its bookmark back and run again. This is safe only if running twice gives the same result, so write results by key and replace them. Don’t add to what’s there.
- **One team’s release sends a thousand times more events.** Give each type a quota. It should ruin that team’s day and nobody else’s.
- **The data’s wrong and nothing has crashed.** The worst kind. Watch the counts by type and by app version, and raise an alarm when a number that’s usually a million is suddenly forty.

**At ten times the load?** Collectors and log partitions scale by adding more. The warehouse bill is what hurts. Do you need all page views in full detail for two years? Keep raw data in cheap storage, and only summaries in the expensive place.

**“Delete everything about me.”** If personal details are spread over petabytes of files, you have a problem. Keep them out of the events, and refer to people by an id that points to one small table. Delete that row and the rest becomes anonymous. It’s much easier to design in than to add.

**Moving from an old pipeline?** Run both for a month and compare daily counts per event type. They’ll differ. Find out why for each one. Half the time, the old system was wrong, and people have been making decisions with it for years. Break that news gently.

**What does it cost?** Compute for the stream is steady. Storage grows for ever unless you decide otherwise. Put an expiry date on every dataset the day you create it.
