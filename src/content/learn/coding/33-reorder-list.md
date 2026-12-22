---
title: Reorder List
group: 6
level: Medium
link: https://leetcode.com/problems/reorder-list/
---

You’re given a linked list. Rearrange it in place so that it goes first, last, second, second-last, third, and so on. Move the nodes themselves, don’t just copy values around.

```text
1 → 2 → 3 → 4          →   1 → 4 → 2 → 3
1 → 2 → 3 → 4 → 5      →   1 → 5 → 2 → 4 → 3
```

## Understand the problem

*What is the unknown?* The same nodes in a new order. Imagine a strip of numbers folded in half, so the end lies over the beginning. Then you read down through the layers.

*What makes it hard?* You need the last node, then the second-last, then the third-last. The list only goes forwards.

> If you had an ordinary Python list and not a linked one, how would you do it? Which ability would you be relying on?

You’d jump to either end by index. The linked version has taken that away.

## Devise a plan

You could pour the nodes into a Python list and get the jumping back. O(n) memory. It’s a legitimate first answer.

To do without it, look at the output again: 1, 5, 2, 4, 3. Take every second one: 1, 2, 3. That’s the first half, untouched. Take the others: 5, 4. That’s the second half, backwards.

So the answer is two lists dealt together like cards, and the job has three parts.

1. Find the middle and cut there.
2. Reverse the second half.
3. Deal the two halves together, one from each.

*Do you know a related problem?* You’ve reversed a list, on Day 1. You’ve walked two lists at once. And finding the middle came as a bonus with Linked List Cycle: when the runner reaches the end, the walker is halfway.

> For five nodes, which half should get the extra one?

The first half, since the output starts and ends with it.

## Carry it out

```python
def reorder_list(head):
    walker = runner = head
    while runner.next and runner.next.next:
        walker = walker.next
        runner = runner.next.next

    second = walker.next
    walker.next = None

    previous = None
    while second:
        second.next, previous, second = previous, second, second.next

    first, second = head, previous
    while second:
        first.next, first = second, first.next
        second.next, second = first, second.next
    return head
```

`walker.next = None` is the scissors. Forget it, and the first half still leads into the second, and you’ll have built a loop.

The compact swaps read right to left: Python collects all the values on the right before touching anything. In an interview, feel free to spend an extra variable. Clear beats clever, especially with someone watching.

In the final loop, `first` moves on to the next node of the first half, and the node we’ve just placed gets pointed at it. The second half is never longer, so it runs out first.

## Look back

One node: no middle to find, `second` is empty, nothing happens. Two nodes: they stay as they are, and that’s right.

Three walks of about n or less. O(n) time, O(1) space.

*Look at the method.* You didn’t have one idea, you had three small ones that you already knew. When a problem feels like too much, take the answer and pull it apart. Often it’s made of old problems with their edges sanded off.

**What people call it:** fast and slow pointers, reversal, merge.
