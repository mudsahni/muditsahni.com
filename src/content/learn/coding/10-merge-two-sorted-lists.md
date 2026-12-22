---
title: Merge Two Sorted Lists
group: 2
level: Easy
link: https://leetcode.com/problems/merge-two-sorted-lists/
---

You’re given the first nodes of two linked lists, each already in increasing order. Join them into a single sorted list by relinking the existing nodes, and return its first node.

```text
1 → 2 → 4
1 → 3 → 4        →   1 → 1 → 2 → 3 → 4 → 4
```

Either list may be empty.

## Understand the problem

*What’s given?* Two lists, both sorted. *What’s wanted?* One list, sorted, made of the same nodes.

Two queues of people, each lined up by height, need to become one queue lined up by height. You’re the person with the clipboard.

> Who goes first in the new queue? How many people do you have to look at to be sure?

Two. Whoever is shortest overall must be at the front of one of the queues, because everyone behind them is at least as tall.

And if one queue is empty from the start? Then there’s nothing to do. Wave the other one through.

## Devise a plan

*Could you solve a part of it?* You’ve just solved the first part: compare the two people at the front and send the shorter one across. What’s left? Two queues, both still sorted, one of them a person shorter. That’s the problem you started with. Do it again.

When one queue runs out, there’s nobody left to compare. The rest of the other queue is already in order and taller than everyone sent so far, so it can walk over as a group.

There’s one fiddly bit, and it’s about the very first person. To add somebody to the new queue, you hook them behind the last person in it. At the beginning there is no last person. You could write a special case, or you could put a traffic cone at the front and let the first real person stand behind the cone. At the end, return whoever is behind the cone.

People call the cone a dummy node. It’s a tiny trick, and it removes the most common bug in linked list questions.

> What happens if both people at the front are the same height?

Either may go. We’ll take the first queue’s, which keeps ties in their original order.

## Carry it out

```python
def merge_two_lists(a, b):
    cone = last = ListNode()
    while a and b:
        if a.val <= b.val:
            last.next, a = a, a.next
        else:
            last.next, b = b, b.next
        last = last.next
    last.next = a or b
    return cone.next
```

`last.next, a = a, a.next` looks like a riddle. Python reads the right-hand side first, so we have hold of both the node and its successor before anything changes. Written on two lines it’s `last.next = a`, then `a = a.next`.

`a or b` picks whichever still has people in it, or `None` if neither has.

At every moment, everything behind the cone is sorted, and nobody still waiting is shorter than `last`. Both stay true after each step, so they’re true at the end.

## Look back

Both empty: the loop is skipped, the cone points to `None`, we return `None`. One empty: the other is waved straight through.

Each node is moved once, so O(n + m) time. We created one cone and nothing else, so O(1) space.

*Is there a use for this somewhere bigger?* A very big one. If you can merge two sorted piles cheaply, you can sort anything: split a mess in half, sort each half the same way, merge. That’s merge sort, and this is its engine.

And remember the cone. Any time you’re building or editing a linked list and the first node keeps needing its own `if`, put something harmless in front of it.

**What people call it:** merging, with a dummy node.
