---
title: Linked List Cycle
group: 4
level: Easy
link: https://leetcode.com/problems/linked-list-cycle/
---

You’re given the first node of a linked list. Decide whether it contains a loop, meaning that if you keep following `next` you’ll come back to a node you’ve already visited.

```text
3 → 2 → 0 → -4
    ↑________|        →  True

1 → 2 → None          →  False
```

Once it works, do it with constant extra memory.

## Understand the problem

*What does a loop look like from the inside?* You keep walking and never reach the end. That’s awkward, because after an hour of walking you still can’t tell whether you’re in a loop or merely on a very long list.

Values don’t help either. A list may contain the value 7 twice without looping. What matters is meeting the same *node* again.

> You’re dropped on an unfamiliar road at night. How could you find out whether it goes in a circle, if you had a bag of chalk? And if you didn’t?

## Devise a plan

With chalk it’s easy. Mark each place as you pass, and if you ever see a mark, you’ve been there. In code that’s a set of visited nodes. O(n) time, O(n) memory. Correct, and a sensible first answer.

Without chalk, bring a friend who runs.

You both start at the same place. You walk one step at a time and your friend runs two. If the road has an end, your friend gets there and phones you. If it’s a circle, neither of you ever leaves it, and at some point the runner comes up behind you.

Could the runner jump right over you, for ever? Think about the gap between the two of you once you’re both in the loop. Each round, you move one and your friend moves two, so the gap shrinks by exactly one. 5, 4, 3, 2, 1, 0. It can’t skip zero.

> Would it still be guaranteed if your friend ran three steps at a time?

Not by that argument. The gap would shrink by two and could go from 1 to -1. Two is the speed that makes the proof easy.

## Carry it out

```python
def has_cycle(head):
    walker = runner = head
    while runner and runner.next:
        walker = walker.next
        runner = runner.next.next
        if walker is runner:
            return True
    return False
```

We compare *after* moving, because at the start they’re standing on the same spot and that proves nothing.

We compare with `is`: the same node, and not merely an equal value.

The loop condition only looks at the runner. The runner is always ahead, so if there’s a cliff, the runner finds it first. It has to check both `runner` and `runner.next`, because it’s about to take two steps.

## Look back

Empty list: `runner` is `None`, so False. One node pointing at itself: both move, both are on it, True.

Without a loop the runner finishes in n/2 rounds. With one, the walker enters the loop within n steps and is caught in fewer than n more. O(n) time, O(1) space.

*Could the method do more?* When the runner is at the end of an ordinary list, the walker is in the middle. You’ve found the halfway point of a list without knowing its length. Put that in a drawer, you’ll want it.

**What people call it:** fast and slow pointers (Floyd’s cycle detection).
