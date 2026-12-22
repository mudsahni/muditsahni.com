---
title: Longest Consecutive Sequence
group: 8
level: Medium
link: https://leetcode.com/problems/longest-consecutive-sequence/
---

Given an unsorted list of whole numbers, find the length of the longest run of consecutive values. The numbers can be anywhere in the list. Aim for O(n) time.

```text
[100, 4, 200, 1, 3, 2]          →  4    (1, 2, 3, 4)
[0, 3, 7, 2, 5, 8, 4, 6, 0, 1]  →  9
```

## Understand the problem

*What does consecutive mean here?* The values follow each other. Their positions have nothing to do with it. That’s the opposite of the substring problems, so read it twice.

*And duplicates?* The second example has two 0s and the answer is 9, not 10. A repeated number doesn’t lengthen the run.

> If there were no time limit, what would you do in one line?

Sort, then walk along counting. O(n log n). A fine first answer, and O(n) tells us there’s something better. What did sorting do for us? It put 3 next to 4. Is there another way of finding out whether 4 exists?

## Devise a plan

Put all the numbers in a set. Now “is there a 4?” is instant.

So from each number, count upwards: is there a 1? a 2? a 3? Until one is missing. That finds every run. The trouble shows if the list is 1 to 1,000. From 1 you count a thousand. From 2 you count 999. From 3, 998. It’s O(n²) again, and most of it is counting tails of a run you’ve already measured.

> You want to measure a queue of people. Where should you stand to do it only once?

At the front. And how do you know someone’s at the front? There’s nobody ahead of them. A number starts a run only if the number before it isn’t in the set.

So: for each number, ask whether `number - 1` exists. If it does, this isn’t the start, so walk on by. If it doesn’t, count upwards from here.

## Carry it out

```python
def longest_consecutive(nums):
    present = set(nums)
    best = 0
    for num in present:
        if num - 1 in present:
            continue
        end = num
        while end + 1 in present:
            end += 1
        best = max(best, end - num + 1)
    return best
```

We go through the set and not the list, so a value that appears a thousand times gets considered once. With the list, a repeated *start* would have its whole run counted again each time.

## Look back

An empty list gives 0. In the first example, 100 and 200 start runs of one, 1 starts a run of four, and 2, 3 and 4 are skipped.

*Is it really O(n)?* There’s that `while` in a `for` again. Count from the numbers’ point of view. Each number is looked at once by the outer loop. And the inner loop touches it only when counting its own run, which happens once, from the start of that run. So a few touches per number.

O(n) time, O(n) space.

The two-line check at the top does the whole job. If many starting points lead to the same work, find the one that’s entitled to do it, and have the others stay out of the way.

**What people call it:** hash set, starting only from the beginnings of runs.
