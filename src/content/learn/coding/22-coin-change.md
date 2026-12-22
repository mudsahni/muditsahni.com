---
title: Coin Change
group: 4
level: Medium
link: https://leetcode.com/problems/coin-change/
---

You have coins of certain values, as many of each as you like, and an amount to pay. What’s the smallest number of coins that makes the amount exactly? Return -1 if it can’t be done.

```text
coins = [1, 2, 5], amount = 11  →  3     (5 + 5 + 1)
coins = [2],       amount = 3   →  -1
coins = [1],       amount = 0   →  0
```

## Understand the problem

*What is the unknown?* A number of coins. *Is it possible to satisfy the condition?* Not always. With only 2s you’ll never make 3, and the -1 is there for you.

Your instinct is the one shopkeepers use: hand over the biggest coin that fits, repeat.

> Coins of 1, 3 and 4. The amount is 6. What does the shopkeeper’s method give? Can you do better?

It gives 4 + 1 + 1, three coins. Two 3s would have done it. Real currencies are designed so that being greedy works, which is why the instinct is so strong and why this problem is a bit cruel.

## Devise a plan

If you can’t trust the biggest coin, you have to consider them all. Let’s borrow the question from Climbing Stairs: *what was the last move?*

Say the amount is 11 and somebody has paid it perfectly. Look at the last coin that went on the counter. It was a 1, a 2 or a 5. Take it away, and what’s left on the counter must be a perfect payment for 10, or 9, or 6. If there were a cheaper way to pay the 6, they’d have used it.

So the best for 11 is one coin plus the best of the bests for 10, 9 and 6. And those are the same question with smaller amounts.

> The best for 6 will be needed by 11, by 8 and by 7. How do you avoid working it out three times?

Fill in a price list from the bottom. Best for 0 is 0 coins. Then 1, then 2, and so on up. By the time you reach an amount, everything it depends on is already written down.

## Carry it out

```python
def coin_change(coins, amount):
    best = [0] + [float("inf")] * amount
    for total in range(1, amount + 1):
        for coin in coins:
            if coin <= total:
                best[total] = min(best[total], best[total - coin] + 1)
    return best[amount] if best[amount] != float("inf") else -1
```

Infinity stands for “no way to pay this”. It behaves nicely: infinity plus one coin is still infinity, so an impossible amount never leaks into a possible one.

With coins 1, 3 and 4, the list goes: 0, 1, 2, 1, 1, 2, 2. For the total of 6 we look back at 5, 3 and 2, which cost 2, 1 and 2. The cheapest is 3, at one coin, and one more makes two. That’s the 3 + 3 the shopkeeper missed.

## Look back

Amount 0: the loop never runs and the answer is 0. Coins of 2 for an amount of 3: 3 looks at 1, which is infinite. -1.

Time is O(amount × number of coins), space O(amount). Notice that it depends on the *size of the amount*. Paying a billion in small coins would hurt.

*Could you see it differently?* Think of amounts as places and coins as roads between them. You want the fewest roads from 0 to 11. The first ring is everything one coin reaches, the second ring everything two coins reach. The first ring to touch 11 is your answer. Same cost, different picture, and some people find it much easier to believe.

**What people call it:** dynamic programming (unbounded knapsack).
