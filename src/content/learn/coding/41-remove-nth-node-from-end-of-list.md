---
title: Remove Nth Node From End of List
group: 7
level: Medium
link: https://leetcode.com/problems/remove-nth-node-from-end-of-list/
---

You’re given a linked list and a number `n`. Remove the n-th node counting from the end, and return the first node. Try to do it in one pass.

```text
1 → 2 → 3 → 4 → 5, n = 2  →  1 → 2 → 3 → 5
1, n = 1                  →  empty
```

## Understand the problem

*What’s given?* A position counted from the wrong side. *What’s awkward?* The list only runs forwards, and you don’t know how long it is.

*What do you need in order to remove a node?* Not the node itself. You need the one *before* it, so that it can point past it.

> What’s the node before the first one? And can the first one be the node to remove?

It can. In `1 → 2` with n = 2 you have to remove the 1. And there’s nobody in front of it.

## Devise a plan

Two passes would do. Walk once to count, say 5. Second from the end is fourth from the front. Walk again and cut. It’s a perfectly good answer, and still O(n).

To do it in one, picture two people carrying a rope between them, walking along the list. The rope is exactly n nodes long. The one in front sets off first and the other starts when the rope goes tight. From then on they walk in step, always the same distance apart. When the one in front falls off the end, where’s the one behind?

Exactly n from the end. The rope did the counting.

> We want the one behind to stop at the node *before* the victim. What should you change?

Make the gap one longer. Or start the back walker one step earlier, in front of the list. And that solves the missing neighbour as well: put a traffic cone before the first node, as in Merge Two Sorted Lists. Now everybody has someone in front of them.

## Carry it out

```python
def remove_nth_from_end(head, n):
    cone = ListNode(0, head)
    behind = cone
    ahead = head
    for _ in range(n):
        ahead = ahead.next
    while ahead:
        ahead = ahead.next
        behind = behind.next
    behind.next = behind.next.next
    return cone.next
```

Follow the example. `ahead` starts at 1 and takes two steps, to 3. `behind` is on the cone. They walk together: 4 and 1, 5 and 2, off the end and 3. `behind` is on 3 and its next is 4, the one to remove.

We return `cone.next` and not `head`, because `head` may be the node we just removed.

## Look back

One node, n = 1: `ahead` takes one step and falls off. The loop is skipped. `behind` is the cone, and it points past the only node to nothing. We return `None`. The nastiest case works with no special treatment.

O(n) time, O(1) space.

An honest remark: one pass with two walkers makes about as many steps as two passes with one. It isn’t really faster. It matters when you truly can only go through once, for example when reading from a stream.

*Where else does a fixed gap help?* Whenever you need “the thing k places before the end” and you won’t know where the end is until you’re there. The log file on your screen that shows the last ten lines is doing something similar.

**What people call it:** two pointers with a fixed gap.
