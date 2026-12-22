---
title: Combination Sum
group: 5
level: Medium
link: https://leetcode.com/problems/combination-sum/
---

You’re given a list of different positive numbers and a target. Find all the combinations that add up to the target. You can use the same number as often as you like. Two combinations are the same if they use the same numbers the same number of times, whatever the order.

```text
candidates = [2, 3, 6, 7], target = 7  →  [[2, 2, 3], [7]]
candidates = [2, 3, 5],    target = 8  →  [[2,2,2,2], [2,3,3], [3,5]]
candidates = [2],          target = 1  →  []
```

## Understand the problem

*What’s wanted?* All of them, spelled out. So expect to explore, as in Subsets.

*What’s different from Subsets?* You can take the same item more than once. And there’s a target, so you can tell early that a path is hopeless.

*Is everything in the data useful?* The numbers are positive, and that matters. If zero were allowed you could add it for ever. If negatives were allowed, going past the target wouldn’t mean you’d failed.

> List all the ways to make 5 from `[2, 3]` as someone careless would, picking any number at each step. What do you see twice?

`2, 3` and `3, 2`. One combination, two routes.

## Devise a plan

*Could you restate the problem?* You’re at a vending machine with a fixed amount of money and you want to spend all of it.

The repeats are the first thing to deal with. We could collect everything and throw out duplicates at the end, but it’s nicer not to create them. So make a rule: walk along the machine from left to right and never go back. Once you’ve moved past the 2s, there are no more 2s. Now `[2, 3]` can happen and `[3, 2]` can’t.

That means at each moment you know two things, how much is left to spend and which slot you’re standing at. You may buy from this slot and stay there, or from any slot further along.

> When should you give up on a path?

When what’s left is less than the price in front of you. If the prices are sorted, everything further along is dearer still, so you can stop looking altogether.

## Carry it out

```python
def combination_sum(candidates, target):
    candidates.sort()
    result = []
    basket = []

    def shop(start, left):
        if left == 0:
            result.append(basket[:])
            return
        for i in range(start, len(candidates)):
            price = candidates[i]
            if price > left:
                break
            basket.append(price)
            shop(i, left - price)
            basket.pop()

    shop(0, target)
    return result
```

The whole problem hangs on one character: `shop(i, ...)`. Passing `i` means you may buy the same thing again. Passing `i + 1` would allow each item only once, and it’s the answer to a different question. Passing `0` would let you walk back, and the duplicates would return.

Take, explore, put back. The same three beats as Subsets.

## Look back

With `[2]` and target 1: the price is more than we have, we break at once, and the result is empty.

The running time is hard to give exactly. The deepest path has target ÷ smallest number steps, with up to n choices at each, so it’s exponential in that depth. Say that, and say that the early `break` cuts it down a lot in practice. The memory, apart from the answers, is the depth.

*Compare it with Coin Change.* Same coins, same target. There you wanted the *fewest*, and could forget how you got to each amount. Here you must show every route, so nothing can be forgotten and no price list will save you. When a question says “how many” or “the least”, look for something to remember. When it says “list them all”, get ready to walk.

**What people call it:** backtracking with pruning.
