---
title: Product of Array Except Self
group: 6
level: Medium
link: https://leetcode.com/problems/product-of-array-except-self/
---

Given a list of whole numbers, return a list in which each entry is the product of all the numbers *except* the one at that position. You may not use division, and it should take O(n) time.

```text
[1, 2, 3, 4]       →  [24, 12, 8, 6]
[-1, 1, 0, -3, 3]  →  [0, 0, 9, 0, 0]
```

## Understand the problem

*What would you do without the restriction?* Multiply everything together and divide by each number. Quick and natural.

> Try that on the second example. What goes wrong?

You’d be dividing by zero. So the ban on division is doing you a favour: the tempting plan breaks on real data. You could patch it by counting zeros, and it would be fiddly. Better to find a plan that doesn’t care.

The slow plan multiplies n - 1 numbers for each position: O(n²). Most of that is repeated. The product for position 3 and for position 4 share nearly every factor.

## Devise a plan

*Could you separate the condition into parts?* “Everything except me” is a strange group. But stand in the row and look around. Everything except me is what’s on my left, and what’s on my right.

So my answer is (product of everything on the left) × (product of everything on the right).

Now, is the left part easy? For the first position there’s nothing on the left. For the second it’s the first number. For the third it’s that times the second. Each person can take the left product from their neighbour and multiply in one number. A single walk gives everyone their left product. A walk back from the other end gives everyone the right one.

> For `[1, 2, 3, 4]`, write down the row of left products and the row of right products. What should go where there’s nothing to multiply?

Left: 1, 1, 2, 6. Right: 24, 12, 4, 1. The empty product is 1, because multiplying by 1 changes nothing. Multiply the rows together: 24, 12, 8, 6.

## Carry it out

There’s no need to store both rows. Write the left products straight into the answer, then come back from the right with one running number.

```python
def product_except_self(nums):
    answer = []
    left = 1
    for num in nums:
        answer.append(left)
        left *= num
    right = 1
    for i in reversed(range(len(nums))):
        answer[i] *= right
        right *= nums[i]
    return answer
```

In both loops we use the running product *before* multiplying in the current number. That order is the “except me”. Swap those two lines and you’d include yourself.

## Look back

With one zero, every other position has it on one side or the other, so gets 0. The zero itself has it on neither side and gets the product of the rest. With two zeros, everybody gets 0. No special cases, and that’s the reward for the better plan.

Two walks, O(n). Not counting the answer, O(1) space.

*Where could you use this?* Whenever a position needs to know about “everyone but me”, or about both sides of itself. Sums, maximums, products: walk once from each side and combine. Somewhere on this list there’s a problem that becomes simple the moment you think of it.

**What people call it:** prefix and suffix products.
