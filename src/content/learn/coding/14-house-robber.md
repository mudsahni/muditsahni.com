---
title: House Robber
group: 3
level: Medium
link: https://leetcode.com/problems/house-robber/
---

You’re a burglar on a street where each house holds a known amount of cash. The alarm goes off if you rob two houses that are next door to each other. What’s the most you can take in one night?

```text
[1, 2, 3, 1]     →  4     (1 + 3)
[2, 7, 9, 3, 1]  →  12    (2 + 9 + 1)
```

## Understand the problem

*What is the condition?* No two neighbours. That’s the only rule. You may leave gaps of two or more houses if it suits you.

> For `[2, 1, 1, 2]`, what’s the best haul? What does that do to the idea of taking every second house?

It’s 4, from the first and last houses, with two skipped in between. The “odds or evens” plan gives 3 and gets thrown out here, which is a cheap place to find out.

Taking the richest house first also fails. Try `[4, 5, 4]`. The greedy burglar grabs the 5 and is locked out of the other two. The patient one goes home with 8.

## Devise a plan

Every house is a yes or a no, so there are a great many possible nights. *Can you find an easier related problem?* How about the same street with fewer houses?

Stand in front of the last house and assume somebody has already worked out the best night for every shorter street. You have two choices.

- **Skip it.** Then your best is whatever the best was for the street without this house.
- **Rob it.** Then the one next door is off limits, and your best is this cash plus the best for the street that ends two houses back.

Take the larger. That’s the whole decision, and it’s the same at each house.

> To decide about one house, how many earlier answers do you need to have in your pocket?

Two: the best up to the previous house, and the best up to the one before that. If you did Climbing Stairs, you’ll recognise the shape. There you added the two earlier answers together. Here you make them compete.

## Carry it out

```python
def rob(nums):
    two_back, one_back = 0, 0
    for cash in nums:
        two_back, one_back = one_back, max(one_back, two_back + cash)
    return one_back
```

Both start at zero, since a street with no houses pays nothing.

Walk `[2, 1, 1, 2]`. After the first house the pair is (0, 2). After the second it’s (2, 2), because 0 + 1 loses to 2. After the third, (2, 3): 2 + 1 beats 2. After the last, (3, 4), because 2 + 2 beats 3. The answer is 4. We never planned to skip two houses in a row. It fell out by itself.

## Look back

O(n) time, O(1) space. One house, no houses, all zeros: all fine.

*Can you check the argument?* The worry with this kind of plan is that being greedy at each step might ruin things later. It isn’t greedy, though. At each house we keep the best answer for “everything so far” and the best for “everything except the last”. No later house can care about any other detail, so nothing useful has been forgotten.

*What if the street is a circle*, so that the first and last houses are neighbours? You can’t have both. So solve the street without the first, solve it without the last, and take the better one. The old answer becomes a tool for the new question, which is Pólya’s favourite sort of ending.

**What people call it:** dynamic programming, one-dimensional.
