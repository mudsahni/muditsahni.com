---
title: Koko Eating Bananas
group: 8
level: Medium
link: https://leetcode.com/problems/koko-eating-bananas/
---

Koko the gorilla has several piles of bananas and `h` hours before the guards come back. She picks a speed of `k` bananas an hour. Each hour she chooses one pile and eats k bananas from it. If the pile has fewer, she finishes it and waits for the hour to end. What’s the slowest speed that lets her finish everything in time?

```text
piles = [3, 6, 7, 11],          h = 8  →  4
piles = [30, 11, 23, 4, 20],    h = 5  →  30
piles = [30, 11, 23, 4, 20],    h = 6  →  23
```

## Understand the problem

*What is the unknown?* A speed. It’s not in the list. We’re choosing it.

*What is the condition?* The hours for all the piles together must be at most h. A pile of 7 at speed 4 takes two hours: four, then three and a rest. So each pile takes pile ÷ k, rounded up.

> Check speed 4 on the first example. Then check speed 3. How long did a check take you?

At 4: 1 + 2 + 2 + 3 = 8 hours. Just in time. At 3: 1 + 2 + 3 + 4 = 10. Caught. Checking a speed is easy. *Finding* it is what we’ve been asked to do.

There’s also a limit on useful speeds. Eating faster than the biggest pile is pointless, since she only gets one pile an hour.

## Devise a plan

So try 1, then 2, then 3, until one works. It’s correct. And if the biggest pile has a billion bananas, you’ll be there for a while.

Look at the results of all those checks in a row, from slow to fast: no, no, no, yes, yes, yes, yes. Could there ever be a no after a yes? If she can finish at speed 4, she can certainly finish at 5. So the noes come first and then the yeses, and there’s one place where it flips.

> You’ve got a long row of noes followed by yeses, and you need to find the first yes. Each look costs you something. Where do you look first?

In the middle. If it’s a yes, the first yes is here or to the left. If it’s a no, it’s to the right. This is Binary Search, and what’s sorted isn’t the list of piles. It’s the *answers*.

## Carry it out

```python
def min_eating_speed(piles, h):
    slow, fast = 1, max(piles)
    while slow < fast:
        speed = (slow + fast) // 2
        hours = sum((pile + speed - 1) // speed for pile in piles)
        if hours <= h:
            fast = speed
        else:
            slow = speed + 1
    return slow
```

My promise this time: *the answer is always between `slow` and `fast`, both included.* If a speed works, it might be the answer, so `fast` stops on it and not one below. If it fails, it can’t be, so `slow` goes one past. When the two meet, only one candidate is left.

The upper end is safe because at `max(piles)` each pile takes an hour, and the problem promises at least as many hours as piles.

`(pile + speed - 1) // speed` is division rounded up, without going through decimals, which lose accuracy with big numbers.

## Look back

As many hours as piles: she has to do one pile an hour, so the answer is the biggest pile, 30 in the second example. Plenty of hours: speed 1.

Each check reads all n piles, and there are about log₂(biggest pile) checks. O(n log m). A billion bananas takes about thirty checks.

*Can you recognise it next time?* Look for “the smallest X such that…” or “the largest X such that…”, where checking a given X is easy and once it works, it keeps working. The least ship capacity to deliver in 5 days. The fewest servers to stay under a latency limit. Don’t calculate the answer. Guess it, check the guess, and halve what’s left.

**What people call it:** binary search on the answer.
