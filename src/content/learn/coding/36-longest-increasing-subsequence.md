---
title: Longest Increasing Subsequence
group: 6
level: Medium
link: https://leetcode.com/problems/longest-increasing-subsequence/
---

Given a list of whole numbers, find the length of the longest subsequence in which each number is strictly larger than the one before. You may skip numbers, but you can’t change their order.

```text
[10, 9, 2, 5, 3, 7, 101, 18]  →  4    (2, 3, 7, 18)
[7, 7, 7, 7]                  →  1
```

First find any correct way. Then see if you can reach O(n log n).

## Understand the problem

*What is a subsequence?* What’s left after crossing some numbers out. They needn’t be neighbours. They do have to stay in order.

*What’s wanted?* The length only. There might be several of that length, and nobody minds.

> Try the greedy approach on `[1, 100, 2, 3, 4]`: start at the front and take whatever’s bigger than the last thing you took. What happens?

You take 1, then 100, and you’re stuck with 2. The best is 4. Being eager to grow early leaves you with a high bar for the rest of the list.

## Devise a plan

Ask what we asked in House Robber. *Stand at one number and suppose it’s the last one you take.* What’s the longest you could have? One (just itself), or one more than the longest that ends at some earlier, smaller number.

So for each position: look back at everything smaller, take the best length among them, add one. The answer is the largest over all positions, because the best sequence has to end somewhere.

That’s O(n²) and perfectly good. Write it if that’s where you are.

For the faster one, play a card game. Deal the numbers one at a time onto piles in a row. A card must go on the leftmost pile whose top card is greater than or equal to it. If there isn’t one, start a new pile on the right.

With 10, 9, 2, 5, 3, 7, 101, 18: the 10 starts a pile, and 9 and 2 go on top. 5 starts a second pile, 3 covers it. 7 starts a third. 101 starts a fourth, 18 covers it. Four piles.

> Why should the number of piles be the answer? Look at a card in pile 3 and ask what was on top of pile 2 when it was placed.

Something smaller. Otherwise the card would have gone there. And that one had something smaller on pile 1. So every card in pile 3 ends an increasing run of three. In the other direction, cards within one pile only go down (or stay equal), so an increasing run can use at most one from each pile. Four piles, no more than four, and at least four.

## Carry it out

The first plan, just as we said it:

```python
def length_of_lis_simple(nums):
    longest = [1] * len(nums)
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:
                longest[i] = max(longest[i], longest[j] + 1)
    return max(longest, default=0)
```

And the card game. Only the top cards matter, and they’re always in increasing order from left to right, so binary search finds the right pile.

```python
from bisect import bisect_left

def length_of_lis(nums):
    tops = []
    for num in nums:
        pile = bisect_left(tops, num)
        if pile == len(tops):
            tops.append(num)
        else:
            tops[pile] = num
    return len(tops)
```

`bisect_left` gives the first top that’s greater than or equal to our number, which is the rule of the game word for word.

## Look back

`[7, 7, 7, 7]`: each 7 covers the previous one. One pile, 1. If you’d used `bisect_right`, equal numbers would start new piles and you’d get 4, which is the answer to the version where equal is allowed.

n cards, one binary search each: O(n log n) time, O(n) space.

A warning. `tops` is *not* the sequence. Here it ends up as 2, 3, 7, 18, which happens to work. Deal `[2, 5, 1]` and `tops` is 1, 5, which never appears in that order. The length is right. The contents are just the lowest bars to clear.

Why does the game work? For each length, the only thing worth remembering is the smallest number a run of that length can end on. A lower bar is never worse, so everything else can be forgotten.

**What people call it:** dynamic programming, or patience sorting with binary search.
