---
title: Find Median from Data Stream
group: 10
level: Hard
link: https://leetcode.com/problems/find-median-from-data-stream/
---

Numbers arrive one at a time. Build something with `add_num(num)`, which takes in a number, and `find_median()`, which returns the median of everything so far. With an even count, the median is the average of the two in the middle.

```text
add_num(1), add_num(2)
find_median()  →  1.5
add_num(3)
find_median()  →  2
```

## Understand the problem

*What is a median?* Line everyone up by height. It’s the person in the middle, or the average of the two in the middle.

*What’s special about the situation?* The numbers never stop, and the question can come at any time. So we want both operations to be quick.

> Suppose you keep all the numbers in a sorted list. Which operation is easy? Which is expensive?

Finding the median is instant. Adding means making room, which shuffles up to n numbers. If you don’t sort at all, it’s the other way round.

## Devise a plan

*Have you kept more than you need?* A sorted list knows the exact position of everybody. The median depends on one or two people in the middle. Whether the shortest person is standing next to the second shortest doesn’t concern us.

So split the room in two: a shorter half on the left, a taller half on the right. The only people who matter are the *tallest of the short half* and the *shortest of the tall half*. The median is one of them, or the average of both.

Someone new walks in. They go into one half or the other. If one half gets too big, its person nearest the middle crosses over.

> What does each half have to be able to do quickly?

Add someone, show the person nearest the middle, and hand them over. For the short half that’s the largest, for the tall half the smallest. Two heaps, back to back.

## Carry it out

Python only has a heap with the smallest at the front. For the short half, store the numbers negated, and the smallest of those is the largest of the originals.

```python
import heapq

class MedianFinder:
    def __init__(self):
        self.short = []
        self.tall = []

    def add_num(self, num):
        heapq.heappush(self.short, -num)
        heapq.heappush(self.tall, -heapq.heappop(self.short))
        if len(self.tall) > len(self.short):
            heapq.heappush(self.short, -heapq.heappop(self.tall))

    def find_median(self):
        if len(self.short) > len(self.tall):
            return -self.short[0]
        return (self.tall[0] - self.short[0]) / 2
```

`add_num` sends everyone on a small tour. The newcomer goes into the short half. The tallest of the short half goes to the tall half. If that makes the tall half bigger, its shortest comes back. It looks wasteful, and it means there’s no case to get wrong: no “is it larger than the median?”, no trouble with the first number.

Two promises hold after each call: nobody in the short half is taller than anyone in the tall half, and the short half has as many people as the tall half, or one more. With both true, `find_median` can’t be wrong.

`self.tall[0] - self.short[0]` looks like subtraction. The short half is stored negated, so it’s really an addition.

## Look back

One number: it goes to the short half, to the tall, and back. The median is that number. Then test two equal numbers, and negative ones, because of those minus signs.

Adding costs O(log n), the median O(1). O(n) memory, as every number is stored.

*What if all the numbers are between 0 and 100?* Keep a count for each value and walk to the middle. A hundred steps at most, and constant memory, however many numbers arrive.

*What if there are billions and an approximate median will do?* That’s the version you’d meet at work. Every dashboard showing p50 or p99 latency has this problem, and they use compact summaries that trade a little accuracy for a lot of memory. If you know this field, the interviewer will enjoy the detour.

**What people call it:** two heaps.
