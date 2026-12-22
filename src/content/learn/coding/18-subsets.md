---
title: Subsets
group: 3
level: Medium
link: https://leetcode.com/problems/subsets/
---

Given a list of different whole numbers, return every possible subset, including the empty one and the full one. Any order will do, with no repeats.

```text
[1, 2, 3]  →  [], [1], [2], [3], [1,2], [1,3], [2,3], [1,2,3]
```

## Understand the problem

*What is the unknown?* All of the subsets. Not a count, not the best one. We have to produce the lot.

A subset ignores order: `[1, 2]` and `[2, 1]` are the same, so only one may appear.

> How many subsets does a list of 3 have? Of 4? What’s the pattern, and why?

8, then 16. It doubles each time. With 10 numbers there are 1,024 subsets, and with 20 there are over a million. No clever idea will make that small, because we have to write them all out. So don’t hunt for a fast solution. Hunt for a tidy one that makes each subset exactly once.

## Devise a plan

Doubling is a strong hint. What happens twice?

Pretend you’re packing a bag from three items on a bed. Pick up the first: take it, or leave it. Pick up the second: take it, or leave it. Same for the third. Two choices, three times, eight ways to pack. Each way of answering the questions gives a different bag, and each bag comes from one set of answers.

*Draw a figure.* At the top, an empty bag. Two branches: with 1, without 1. Each splits again for 2, and again for 3. The eight leaves along the bottom are the answer.

So we need to walk the entire tree of decisions. You go down one path to the end, note what’s in the bag, go back to the last decision, change your mind and go down the other side.

> When you change your mind about an item, what must you do to the bag before going on?

Take the item back out. It’s one bag, shared by every path. If you don’t tidy up, the next path starts with somebody else’s socks in it.

## Carry it out

```python
def subsets(nums):
    result = []
    bag = []

    def decide(i):
        if i == len(nums):
            result.append(bag[:])
            return
        bag.append(nums[i])
        decide(i + 1)
        bag.pop()
        decide(i + 1)

    decide(0)
    return result
```

Read the last four lines of `decide` as a sentence: take it, see where that leads, put it back, see where that leads.

`bag[:]` makes a copy. There’s only one bag, and by the end it’s empty. If you save the bag itself eight times, you’ll get eight references to the same empty bag and ten confusing minutes.

## Look back

An empty list gives `[[]]`, one subset, the empty one. Correct, if a bit philosophical.

2ⁿ subsets, up to n items to copy for each: O(n · 2ⁿ) time. Besides the output, memory is O(n) for the bag and the calls.

*Can you derive it differently?* Start with a list containing only the empty subset. For each number, copy every subset you have and add the number to the copies. `[]` becomes `[], [1]`, which becomes `[], [1], [2], [1,2]`. There’s the doubling, right in front of you.

```python
def subsets_by_doubling(nums):
    result = [[]]
    for num in nums:
        result += [subset + [num] for subset in result]
    return result
```

Choose, explore, un-choose. It’s known as backtracking, and you now have the full skeleton. What changes from one problem to the next is what counts as a choice, when you’re allowed to stop, and which paths aren’t worth walking.

**What people call it:** backtracking.
