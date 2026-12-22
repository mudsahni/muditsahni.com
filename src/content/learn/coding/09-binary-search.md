---
title: Binary Search
group: 2
level: Easy
link: https://leetcode.com/problems/binary-search/
---

You’re given a list of different whole numbers in increasing order, and a target. Return the target’s position, or -1 if it isn’t there. It must take O(log n) time.

```text
nums = [-1, 0, 3, 5, 9, 12], target = 9  →  4
nums = [-1, 0, 3, 5, 9, 12], target = 2  →  -1
```

## Understand the problem

*What have you been given?* A list, and one precious fact about it: it’s in order. *Have you used all the data?* If your plan would work equally well on a jumbled list, you’ve left something valuable on the table.

The time limit is a clue as well. O(log n) means that doubling the list should cost you about one more look. For a million numbers you get roughly twenty looks. You certainly can’t read them all.

> I’m thinking of a number between 1 and 100, and I’ll tell you “higher” or “lower”. What’s your first guess? Why isn’t it 2?

## Devise a plan

You said 50. If you’d said 2, I’d have said “higher”, and you’d have learned almost nothing. A guess in the middle throws away half the possibilities whatever the reply.

Same here. Look at the middle number. If it’s too small, everything to its left is too small as well, since they’re in order. Gone, in one look. If it’s too big, the right half goes.

The idea takes a minute. Getting it right takes care, and the way to be careful is to decide exactly what your two bookmarks mean, and never break the promise. Here’s mine:

*If the target is anywhere, it’s between `lo` and `hi`, both included.*

Everything follows from it. When should you stop? When nothing is left between them, so when `lo` has gone past `hi`. If the middle is too small, can `lo` move to the middle? The middle has been checked, so it’s no longer a candidate, and `lo` goes one past it.

> The two bookmarks are on neighbouring numbers and the middle works out to be the left one. If you moved `lo` to the middle and not past it, what would happen?

Nothing. For ever.

## Carry it out

```python
def search(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1
```

Take each line back to the promise. `hi` starts at the last real position because both ends are included. `<=` because when the bookmarks meet there’s still one number left to check. `mid + 1` and `mid - 1` because the middle has had its turn.

Each lap makes the gap strictly smaller, so the loop has to end.

Looking for 2 in the example: middle is 3, too big. Then -1, too small. Then 0, too small. Now `lo` is 2 and `hi` is 1. They’ve crossed, so it isn’t there.

## Look back

Try an empty list. `hi` is -1, the loop never starts, we get -1. One element works. So does a target smaller or larger than everything.

O(log n) time, O(1) space.

In Java or C++, `lo + hi` can overflow on giant arrays, so people write `lo + (hi - lo) / 2`. Python’s integers grow as needed. That bug sat in Java’s own library for years, which should make us all feel better.

*What did we really use?* Order, yes. But look closer. All we needed was a question whose answer tells us which half to throw away. “Is this too small?” flips from yes to no exactly once along a sorted list. Any question that flips once will do, whether or not there’s a list in sight. Keep that one safe.

**What people call it:** binary search.
