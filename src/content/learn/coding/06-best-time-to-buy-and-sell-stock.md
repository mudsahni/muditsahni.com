---
title: Best Time to Buy and Sell Stock
group: 1
level: Easy
link: https://leetcode.com/problems/best-time-to-buy-and-sell-stock/
---

You’re given a stock’s price on each day. You may buy once and sell once, and the sale has to be on a later day. What’s the largest profit you could have made? If there’s no way to make money, the answer is 0.

```text
[7, 1, 5, 3, 6, 4]  →  5    (buy at 1, sell at 6)
[7, 6, 4, 3, 1]     →  0
```

## Understand the problem

*What is the unknown?* One number, the best profit. They don’t ask which days.

*What is the condition?* Buy before you sell. In the first example the highest price is 7 and the lowest is 1, a lovely difference of 6, and completely useless, because the 7 came first. You’d need a time machine, and with a time machine you wouldn’t be doing interview questions.

So “largest minus smallest” is out. *Is every part of the condition used?* The order of the days is a part of it, and any plan that ignores the order is wrong.

> For `[3, 8, 1, 5]`, what’s the answer? Is the cheapest day involved?

## Devise a plan

The answer there is 5: buy at 3, sell at 8. The cheapest day was 1, and it came too late to beat it. So finding the cheapest day and then the best day after it fails too. Good to know before writing any code.

The honest slow plan is to check every pair of days. Let’s look at it from a different angle.

Suppose you’ve decided to sell today. No arguments, today’s the day. When do you wish you had bought? On the cheapest day so far, obviously. You don’t care about the second cheapest. You don’t care which day it was.

> If you walk through the days in order, what one number would you have to remember to answer that instantly?

Only the lowest price so far. For each day, imagine selling, work out the profit, and keep the best. Then let today’s price into the running for lowest. By the end you’ve considered every possible selling day, each with its perfect buying day.

## Carry it out

```python
def max_profit(prices):
    lowest = prices[0]
    best = 0
    for price in prices:
        best = max(best, price - lowest)
        lowest = min(lowest, price)
    return best
```

`best` starts at 0, which covers the miserable case where prices only fall: staying home is always allowed.

On `[3, 8, 1, 5]`: at 3 the profit is 0. At 8 it’s 5. At 1 it’s negative, so best stays 5, and lowest drops to 1. At 5 it’s 4, not enough. We return 5, and the late cheap day did no harm.

## Look back

One pass, O(n) time, two variables of memory.

*Can you see it at a glance?* Draw the prices as a line. At each point you’re measuring how far you’ve climbed above the lowest valley behind you. The answer is the biggest climb.

*Can you use the method elsewhere?* You took a question about pairs and pinned down one half of it. “Best pair” became “for each selling day, what’s the best I could have done before it?” Whenever a problem asks for the best pair and the order matters, try standing on the right-hand one and asking what you’d want to have remembered about everything to your left.

Later versions let you trade many times, or charge you a fee, or make you wait a day after selling. The memory grows by a number or two. The walk stays the same.

**What people call it:** one pass with a running minimum.
