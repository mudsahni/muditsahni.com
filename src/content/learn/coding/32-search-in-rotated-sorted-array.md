---
title: Search in Rotated Sorted Array
group: 6
level: Medium
link: https://leetcode.com/problems/search-in-rotated-sorted-array/
---

A sorted list of different numbers was cut at some unknown place and the two pieces were swapped. Given the result and a target, return the target’s position, or -1. It must take O(log n) time.

```text
nums = [4, 5, 6, 7, 0, 1, 2], target = 0  →  4
nums = [4, 5, 6, 7, 0, 1, 2], target = 3  →  -1
```

## Understand the problem

*Draw a figure.* Plot the numbers as heights. It’s a slope that climbs, falls off a cliff, and climbs again from lower down. There is at most one cliff. If the cut was at the very end, there’s none, and that has to work too.

*What is the condition on time?* O(log n), so each look has to throw away half of what’s left.

> In a normal binary search, comparing the target with the middle tells you which half to drop. Try it here: the middle is 7 and the target is 0. The target’s smaller, so go left?

And you’d be wrong. The 0 is on the right, beyond the cliff.

## Devise a plan

*Could you keep a part of the condition?* The whole list isn’t in order. Is any of it?

Cut the picture in the middle. There’s one cliff, and it can only be in one of the two halves. So the other half is an ordinary, honest slope. Always, wherever you cut.

And in an honest slope you can check at a glance whether the target belongs there: is it between the two ends? If yes, go in. If no, it must be in the other half, if it’s anywhere. We never have to reason about the strange half at all. We only rule it in by ruling the good half out.

> How can you tell which half is the honest one by looking at just two numbers?

Compare the left end with the middle. If the left end is smaller or equal, there was no cliff between them. Otherwise the cliff is on the left, and the right half is the good one.

## Carry it out

```python
def search_rotated(nums, target):
    lo, hi = 0, len(nums) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[lo] <= nums[mid]:
            if nums[lo] <= target < nums[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        else:
            if nums[mid] < target <= nums[hi]:
                lo = mid + 1
            else:
                hi = mid - 1
    return -1
```

The `<=` in `nums[lo] <= nums[mid]` isn’t decoration. When two numbers are left, the middle *is* the left end. A slope with one number on it is honest, and `<` would call it broken. Try `[3, 1]` looking for 1 to see it matter.

In the range checks, the ends are included because we haven’t looked at them, and the middle isn’t because we have.

## Look back

Follow target 0. The middle is 7. The left half, 4 to 7, is honest, and 0 isn’t in it, so go right. Now 0, 1, 2, with 1 in the middle. The left part, 0 to 1, is honest, and contains 0. Go left. Found, position 4.

O(log n) time, O(1) space.

*What if there could be duplicates?* Then `[1, 1, 1, 0, 1]` might have equal numbers at the left end, the middle and the right, and you can’t tell which half is honest. All you can do is shave one off and try again, so the worst case becomes O(n). It’s a favourite follow-up.

Pólya likes to ask whether you could *keep only a part of the condition and drop the other part*. You did. Half the list was sorted, and half was enough.

**What people call it:** binary search on a rotated array.
