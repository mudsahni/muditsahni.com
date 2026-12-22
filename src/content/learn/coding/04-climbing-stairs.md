---
title: Climbing Stairs
group: 1
level: Easy
link: https://leetcode.com/problems/climbing-stairs/
---

A staircase has `n` steps. Each time you move, you climb either one step or two. In how many different ways can you reach the top?

```text
n = 2  →  2    (1+1, 2)
n = 3  →  3    (1+1+1, 1+2, 2+1)
n = 4  →  5
```

## Understand the problem

*What is the unknown?* A count. Nobody wants to see the actual routes, which is a relief, because there are a lot of them.

*What does “different” mean?* Order matters. One then two is a different climb from two then one, as the example for 3 shows.

> Write out all the ways for 4 before you go on. It takes thirty seconds. Then try 5, and pay attention to when it starts to annoy you.

Around n = 5 you’ll wish you could reuse the work you did for 4. Hold on to that irritation. It’s the solution trying to get in.

## Devise a plan

*If you cannot solve the proposed problem, try to solve first some related problem.* We’d like to know the ways for 10 steps. Do the ways for 9 help?

Don’t think about the first move. Think about the last one. You’re standing at the top of ten steps, slightly out of breath. Where were you a moment ago?

There are only two possibilities. You were on step 9 and took one step, or on step 8 and took two. Every climb in the world ends in one of those ways, and no climb ends in both. So the number of ways to reach 10 is the ways to reach 9 plus the ways to reach 8.

That holds for every step. Each answer is the sum of the two before it. Begin with the ones you can see: one way to climb one step, two ways to climb two. Then 3, 5, 8, 13. You may recognise the family.

> Why does nothing get counted twice? Say it in a sentence before opening the code.

## Carry it out

If you write “ways(n) = ways(n−1) + ways(n−2)” directly as a function that calls itself, it’s correct and horribly slow. To find `ways(10)` it works out `ways(8)` twice, `ways(7)` three times, and so on until the fans come on.

Walk up from the bottom instead. To get the next number you need only the last two, so that’s all we carry.

```python
def climb_stairs(n):
    before, here = 1, 1
    for _ in range(n - 1):
        before, here = here, before + here
    return here
```

`before` starts as the ways to stand on the ground, which is 1: do nothing. It feels like a cheat, but check it. The ways to reach step 2 should be ways to step 1 plus ways to the ground, so 1 + 1 = 2. Right.

For n = 4 the pair goes (1,1), (1,2), (2,3), (3,5). The answer is 5, same as your list on paper.

## Look back

n = 1 skips the loop and gives 1. Good. Time O(n), space O(1).

*Could you change the problem a little?* What if you could also climb three at a time? The last move now has three possible origins, so you add the previous three. What if step 7 is broken? Its count is zero and everything else carries on as normal. You didn’t have to rethink anything, which is a sign that the idea was the right one.

What to take with you is the question *what was the last move?* It turns a problem about whole journeys into a problem about one step plus a journey you’ve already counted. That way of working goes by the unhelpful name of dynamic programming. You’ll see it again wherever a big answer is made of smaller answers to the same question.

**What people call it:** dynamic programming, one-dimensional.
