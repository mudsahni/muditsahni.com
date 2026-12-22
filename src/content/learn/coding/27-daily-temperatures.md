---
title: Daily Temperatures
group: 5
level: Medium
link: https://leetcode.com/problems/daily-temperatures/
---

You’re given the temperature for each day. For each one, work out how many days you’d have to wait for a warmer day. If it never comes, the answer for that day is 0.

```text
[73, 74, 75, 71, 69, 72, 76, 73]  →  [1, 1, 4, 2, 1, 1, 0, 0]
```

## Understand the problem

*What’s wanted?* A list of waits, one per day. A number of days, and not a temperature.

*What does warmer mean?* Strictly warmer. If today is 70 and tomorrow is 70, keep waiting.

> Look at day 2 (75 degrees). Its answer is 4. What happened on the days in between, and did any of them get their answer before day 2 did?

Day 2 waited through 71, 69 and 72 until the 76. Meanwhile 69 got its answer from the 72, and so did 71. The youngest waiters got served first.

## Devise a plan

For each day, look ahead until you find something warmer. It works, and in a long cold autumn every day scans to the end: O(n²).

Turn it round. Rather than each day looking for its answer, let each new day ask: *who have I been the answer to?*

Imagine a waiting room. Each day comes in and sits down until someone warmer arrives. Who can be in the room together? Say 75 is sitting there and 71 comes in. 71 can’t help 75, so it sits next to it. Then 69 sits. Then 72 arrives. It frees 69, it frees 71, and it can’t free 75, so it sits down too.

> What do you notice about the temperatures in the waiting room, from the first seat to the last?

They’re always in decreasing order. They must be, because anyone who came in warmer would have sent the cooler ones home. So a newcomer only needs to talk to the last person in the row. If they’re cooler, free them and talk to the next. The first time you meet someone who isn’t, you can stop, because everyone beyond them is at least as warm.

Last in, first to be checked. You’ve met that pile of plates before.

## Carry it out

The room keeps positions, not temperatures. From a position you can look up the temperature, and you need it to count days.

```python
def daily_temperatures(temps):
    wait = [0] * len(temps)
    room = []
    for today, temp in enumerate(temps):
        while room and temps[room[-1]] < temp:
            day = room.pop()
            wait[day] = today - day
        room.append(today)
    return wait
```

Anyone still in the room at the end never met a warmer day. Their wait was 0 from the start, so there’s nothing to do.

Is each answer the *first* warmer day? A day leaves the moment somebody warmer turns up, so yes. If there had been an earlier one, it would have left then.

## Look back

All the same temperature: nobody is ever freed, all zeros. Rising every day: everyone waits one day, and the last waits 0.

There’s a `while` inside a `for`, so let’s count properly. Each day enters the room once and leaves at most once. That’s at most 2n events. O(n) time, O(n) space.

*Where else would this work?* Any time you’re asked for the *next bigger* or *next smaller* thing. The general form is a pile kept in order, where newcomers push out the ones they beat. When you’re stuck with each item looking ahead, try letting the items ahead look back.

**What people call it:** monotonic stack.
