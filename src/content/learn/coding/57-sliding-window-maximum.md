---
title: Sliding Window Maximum
group: 10
level: Hard
link: https://leetcode.com/problems/sliding-window-maximum/
---

A window of width `k` slides along a list of numbers, one step at a time. Return the largest number in the window at each position. Aim for O(n).

```text
nums = [1, 3, -1, -3, 5, 3, 6, 7], k = 3  →  [3, 3, 5, 5, 6, 7]
nums = [1], k = 1                         →  [1]
```

## Understand the problem

*What’s wanted?* One maximum per window position, so n − k + 1 of them.

> The window moves one step, one number comes in and one goes out. If the newcomer is bigger than the current maximum, easy. What if the one that’s leaving *was* the maximum?

Then you need the second best. And you haven’t kept track of it. You’ve seen this in Min Stack: a single variable knows the present and has no plan for the future.

## Devise a plan

Checking all k numbers every time is O(n · k). Let’s see who actually needs to be remembered.

Think of a sports team that always fields its best player, where everyone retires after k seasons. A new player joins, and is better than Ravi, who’s already there. Will Ravi ever be the best again? The newcomer is better *and* will retire later. For as long as Ravi’s around, so is the newcomer. Ravi can clean out the locker now.

So when somebody joins, everyone who’s weaker leaves, whatever they were hoping for. Who’s left? A line of players, each weaker than the one before, each joined later. The first is the best at the moment, and the others are waiting for the ones ahead to retire.

> When does the first in line leave, and how do you notice?

When they’ve been there for k seasons. So keep *positions* and not values. The position tells you when they joined, and you can look the value up.

People leave from the back when they’re outclassed, and from the front when they’re too old. We need something that’s quick at both ends: a deque.

## Carry it out

```python
from collections import deque

def max_sliding_window(nums, k):
    line = deque()
    result = []
    for i, num in enumerate(nums):
        while line and nums[line[-1]] <= num:
            line.pop()
        line.append(i)
        if line[0] == i - k:
            line.popleft()
        if i >= k - 1:
            result.append(nums[line[0]])
    return result
```

At step i the window covers i − k + 1 to i. So position i − k has just dropped out. Only one position leaves per step, so an `if` is enough.

We start recording at i = k − 1, when the first window is full.

Run the start of the example. 1 joins. 3 joins and 1 goes. −1 joins behind 3: record 3. −3 joins behind them: record 3. Then 5 arrives and clears everyone out, just as the 3 was due to retire anyway. Record 5.

## Look back

With k = 1 each number is its own maximum. With falling numbers nobody’s ever outclassed, and they leave one by one from the front, of old age.

Each position joins once and leaves once. O(n) time, O(k) space.

*Have you seen this line-up before?* It’s the waiting room from Daily Temperatures, where a warm day sent the cooler ones home. The only addition is a back door for those who’ve been in too long.

There’s an alternative with a heap: push each number with its position, and before reading the maximum throw away any that are out of date. O(n log n), easier to come up with, and a respectable answer if the deque doesn’t occur to you.

Ravi is the bit to remember. As soon as someone can’t win any more, stop carrying them. The line stays short, and it sorts itself.

**What people call it:** monotonic deque.
