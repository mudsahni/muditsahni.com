---
title: Metrics and Monitoring
group: 5
---

*“Design the system that watches all our servers. Engineers want graphs, and they want to be woken up when something’s wrong.”*

## Understand the problem

*What is the unknown?* Two things that look like one. *Graphs*, which people look at when they’re curious or worried. And *alerts*, which have to work when nobody’s looking.

Ask:

- How many machines, how many metrics each, how often?
- How long do we keep them, and in how much detail?
- How soon after a failure must the alarm ring?
- Only numbers? Or logs and traces too? (Say only numbers. The others are different systems.)

> Your monitoring runs in the same data centre, on the same network, with the same login service as everything it watches. What’s the worst moment to find that out?

A monitor that goes down together with its patient is decoration. Keep it on your list for the end.

Numbers: 10,000 machines, 500 metrics each, every 10 seconds. That’s 500,000 points a second, and 5 million different *series*. A series is one line on a graph: one metric with one set of labels, such as `latency{service=checkout, region=mumbai}`. A plain point takes 16 bytes, a time and a value, so about 700 GB a day.

## Devise a plan

*Look at the data.* What’s peculiar about it?

- It’s only ever added. No one edits yesterday’s CPU usage.
- Nearly all reading is about the last few hours.
- Neighbouring points are almost the same. The time goes up by 10 each time, and the values hardly move.
- One lost point doesn’t matter to anyone.

> A general-purpose database assumes none of that. Which of those four could save you the most money?

The third. If the times go 10:00:00, 10:00:10, 10:00:20, don’t store them. Store “every 10 seconds”, and then only note the exceptions. Facebook’s [Gorilla](https://blog.acolyer.org/2016/05/03/gorilla-a-fast-scalable-in-memory-time-series-database/) found that about 96% of its timestamps shrank to a single bit like this, and the data as a whole got about twelve times smaller. Our 700 GB a day becomes about 60.

The second gives you the layout. Keep the last day in memory, compressed, for speed. Write older blocks to disk. The first says that blocks, once written, never change, so they’re easy to copy and to cache.

And the fourth frees you from the machinery that the click counter needed. No exactly-once here. Drop a point and move on.

**Push or pull?** Machines can send their numbers, or the monitor can go round and collect them. If it collects, it notices when a machine doesn’t answer, and that’s news in itself. If machines send, silence could mean anything. On the other hand, a job that lives for three seconds will be gone before the collector comes by. I’d choose pull for servers, with a small gateway where short jobs can leave their numbers.

## Carry it out

```flow
Servers -(collected every 10 s)-> Collectors -> Recent store (memory + log)
Recent store (memory + log) -> Blocks on object storage -> Rolled up: 1 min, 1 hour
Query service -> Recent store (memory + log)
Query service -> Blocks on object storage
Alert rules -> Query service
Alert rules -> Alert manager -> On-call engineer
```

The trick with the times is so simple that it’s worth writing yourself:

```python
def squeeze(times):
    first, step = times[0], times[1] - times[0]
    surprises = []
    expected_step = step
    for before, now in zip(times[1:], times[2:]):
        actual = now - before
        surprises.append(actual - expected_step)
        expected_step = actual
    return first, step, surprises

def unsqueeze(first, step, surprises):
    times = [first, first + step]
    for surprise in surprises:
        step += surprise
        times.append(times[-1] + step)
    return times
```

For a well-behaved machine, `surprises` is a long row of zeros, and a zero costs one bit. For values, compare each with the one before in binary. Similar numbers share most of their bits, so store only the part that changed.

**Finding series.** “Latency for checkout, all regions” needs an index from label to series: `service=checkout` → a list, `metric=latency` → a list, take what they share. It’s how a search engine finds pages with two words.

**Beware of labels.** Each new combination is a new series. Someone adds `user_id` as a label, with good intentions, and 5 million series become 5 billion. This kills more monitoring systems than anything else. Set a limit per team, and refuse politely when it’s reached.

**Rolling up.** Nobody needs ten-second detail from last March. After two weeks keep one point a minute, after a few months one an hour. For each, store the minimum, maximum, sum and count. Not the average alone, or the spike that took the site down will be smoothed into a gentle hill.

Percentiles are worse. *You can’t average them.* The 99th percentile of ten machines isn’t the average of their ten 99th percentiles. Store counts in buckets (under 10 ms, under 50, under 100…) and add up the buckets. Then calculate.

**Alerts.** A rule is a query that runs every few seconds: “error rate above 2% for five minutes”. The *for five minutes* prevents most false alarms. When a rack loses power, 200 alerts fire at once, so group them and send one message. People who get woken for nothing learn to sleep through it. That’s a design failure too.

## Look back

- **A collector dies.** Run them in pairs that collect the same things, and drop the duplicates when reading.
- **Someone asks for two years of everything.** Limit how much one query may read. Use the rolled-up data for long ranges automatically.
- **The alerting itself breaks.** Who’ll tell you? An alert that *always* fires, sent to a small service somewhere else entirely. When that service stops hearing it, it rings you. It’s called a dead man’s switch, and it answers the question from step one.
- **The whole region is down.** So is the monitor in it. Watch each region from another one, at least for the few things that matter most.

**At ten times the load?** Split by series and add machines. Queries that touch many series are the painful part, so calculate the popular ones in advance and store the result as a new series.

**Moving to it?** Send metrics to both. Rebuild the twenty dashboards people really use (check the logs, it will be about twenty). Move the alerts last, and let them ring in both places for a few weeks.

**What does it cost?** It’s proportional to the number of series, so show each team its own number every month. Nothing else reduces it as quickly.

*Which question did the work here?* “What’s peculiar about the data?” Every saving came from something that’s true of this data and not of data in general.
