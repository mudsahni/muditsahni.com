---
title: Reverse Linked List
group: 1
level: Easy
link: https://leetcode.com/problems/reverse-linked-list/
---

You’re given the first node of a singly linked list. Each node holds a value and points to the next one, and the last points to nothing. Reverse the list and return the new first node.

```text
1 → 2 → 3 → 4 → None
4 → 3 → 2 → 1 → None
```

An empty list comes back empty.

## Understand the problem

*What do you have?* One node, the first. From it you can reach the second, from that the third. You can’t jump to the end, and you can’t go backwards.

*What do you want?* The same nodes with every arrow turned round. The old first node ends up pointing at nothing, and the old last node becomes the front door.

*Draw a figure.* Please do this one on paper. Four boxes, three arrows. Now turn the first arrow round so that 2 points back at 1.

> You’ve just redirected an arrow. Where is the rest of the list, and how would you find it again?

## Devise a plan

You could copy the values into an ordinary list, walk the nodes again and write them back in the opposite order. It works. It uses extra memory and dodges the question, so the interviewer will smile politely and ask for the other way.

Think about one node in the middle. Turning its arrow round means pointing it at the node before it. But a node has no idea who came before it. So we must carry that with us as we walk.

The second difficulty is the one you met on paper. The moment a node points backwards, the path forwards is gone. It’s like crossing a river on stepping stones and picking up each stone as you leave it. Before you lift one, make sure you know where the next is.

That gives us everything we need to hold at once: the part already reversed, the node in our hand, and the first node of what’s left. Three fingers.

> With three fingers on the drawing, do the whole list by hand. Write down the four small moves you repeat at each node.

## Carry it out

The four moves: remember what’s next, turn the arrow round, shift the first finger, shift the second.

```python
def reverse_list(head):
    previous = None
    current = head
    while current:
        rest = current.next
        current.next = previous
        previous = current
        current = rest
    return previous
```

`previous` starts as `None`, and that’s no accident. The old first node becomes the last node, so it should point at nothing.

At the top of every loop one sentence is true: *`previous` is the front of a correctly reversed list, and `current` is the front of everything untouched.* It’s true at the start, when nothing is reversed. Each lap moves exactly one node across. When `current` runs out, the untouched part is empty, so `previous` is the front of the whole reversed list. That sentence is your proof.

## Look back

Try the smallest cases. An empty list: the loop never runs and we return `None`. One node: it’s pointed at `None`, where it already pointed, and returned.

Time O(n), space O(1).

*Can you derive the result differently?* Yes, by trusting a smaller version of yourself. Suppose someone hands you everything after the first node, already reversed. All that’s left is to hang the first node on the end:

```python
def reverse_list_recursive(head):
    if not head or not head.next:
        return head
    new_head = reverse_list_recursive(head.next)
    head.next.next = head
    head.next = None
    return new_head
```

It’s pretty, and it uses O(n) of call stack, so a very long list will crash it. Know both and write the loop.

One last thing. Before you overwrite a pointer, ask who else knew what it was pointing to. If the answer is nobody, save it first.

**What people call it:** linked list pointers, iterative and recursive.
