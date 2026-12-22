---
title: Two Sum II
group: 3
level: Medium
link: https://leetcode.com/problems/two-sum-ii-input-array-is-sorted/
---

Two Sum again: find two numbers in a list that add up to the target. This time the list is sorted in increasing order, you must use only constant extra memory, and positions are counted from 1. There’s exactly one answer.

```text
[2, 7, 11, 15], target = 9   →  [1, 2]
[2, 3, 4],      target = 6   →  [1, 3]
[-1, 0],        target = -1  →  [1, 2]
```

## Understand the problem

*Have you seen it before? Or have you seen the same problem in a slightly different form?* Pólya might as well have written that line for this question.

So let’s be careful about what’s different. The guest book from last time used O(n) memory, and it’s now forbidden. In exchange we’ve been told the list is sorted. A trade like this usually means the new fact can do the work of the thing they’ve taken away.

And the positions start at 1. It’s a tiny detail that fails a lot of submissions.

> Take the smallest and the largest number and add them. Suppose the total is too big. What do you know now that you didn’t before?

## Devise a plan

Say the list is `[2, 5, 8, 14, 20]` and the target is 13. 2 + 20 = 22, too big.

Think about the 20. It was just paired with the *smallest number available*, and even that was too much. Every other partner would make it worse. So the 20 can’t be in the answer with anybody. Cross it out for good.

Now 2 + 14 = 16, too big. Out goes the 14, for the same reason. 2 + 8 = 10, too small. Look at the 2: it was given the *largest number still available*, and it wasn’t enough. The 2 is finished.

5 + 8 = 13. There it is.

Each comparison eliminates one number completely, and never the wrong one. That’s the thing to say out loud in an interview, because it’s the reason this works at all.

## Carry it out

```python
def two_sum_sorted(numbers, target):
    left, right = 0, len(numbers) - 1
    while left < right:
        total = numbers[left] + numbers[right]
        if total == target:
            return [left + 1, right + 1]
        if total < target:
            left += 1
        else:
            right -= 1
```

Too small, and the only way up is to swap the small number for a bigger one, so `left` moves. Too big, and `right` moves.

`left < right` and not `<=`: they need to be two different positions.

## Look back

Try `[3, 3]` with 6. They sit in positions 1 and 2, the total matches, done.

At most n - 1 moves before the fingers meet. O(n) time, O(1) space.

*Have you used all the data?* Yes, and you can point to where. Without sorting, “this was the smallest partner available” isn’t true and the whole argument falls down. When you use a fact, know exactly which line depends on it.

You could also have taken each number and hunted for its partner with a binary search. That’s O(n log n). It uses the sorting, just less greedily.

Notice that you never went looking for the answer. You threw out what couldn’t be part of it, one number at a time, and the answer was what you were left holding.

**What people call it:** two pointers on a sorted array.
