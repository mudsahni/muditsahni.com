---
title: Invert Binary Tree
group: 1
level: Easy
link: https://leetcode.com/problems/invert-binary-tree/
---

You’re given the root of a binary tree. Turn the tree into its mirror image, so that every left child becomes a right child and the other way round. Return the root.

```text
      4                 4
    /   \             /   \
   2     7     →     7     2
  / \   / \         / \   / \
 1   3 6   9       9   6 3   1
```

An empty tree stays empty.

## Understand the problem

*What is the unknown?* The same nodes, hung the other way.

Hold a mirror to the right of the drawing. The 2 and the 7 trade places, which is easy to spot. Look at the bottom row too: `1 3 6 9` has become `9 6 3 1`. The 1 used to be at the far left and is now at the far right.

> If you swapped the values 2 and 7 and stopped, what would be wrong? What if you swapped the whole branches hanging from the 4 and stopped?

Swapping whole branches gets you halfway there. The branch with the 7 is now on the left, and inside it 6 is still to the left of 9.

## Devise a plan

Imagine you’re the node at the top and you have two assistants, one for each side. You’re lazy, in the respectable way good engineers are lazy. What’s the least you can do yourself?

Tell the left assistant: “mirror everything on your side.” Tell the right one the same. When they come back, swap them. Done.

How do the assistants manage it? They each have two assistants of their own, and they say the same thing. This goes on until somebody is asked to mirror an empty spot, and reports back at once that the job is finished.

*Can you solve a part of the problem?* That’s all this is. Each node solves one swap. The rest is delegation.

A tree is made of smaller trees, so instructions for a tree can be made of the same instructions for smaller trees. When you’re stuck on a tree question, ask what one node would say to its children, and what it would do with their answers.

## Carry it out

```python
def invert_tree(root):
    if not root:
        return None
    root.left, root.right = invert_tree(root.right), invert_tree(root.left)
    return root
```

Python works out everything to the right of the `=` before it assigns anything, so neither side gets overwritten while we still need it. In a language without that courtesy you’d keep one child in a temporary variable.

Convince yourself from the bottom up. A leaf has two empty children, and swapping nothing with nothing leaves it alone, which is right. A node one level above gets back two correct mirrors and swaps them, so it is now a correct mirror too. That reasoning climbs all the way to the root.

## Look back

*Check it with a lopsided tree.* A 1 whose only child is a 2 on the left should become a 1 with a 2 on the right. The empty right side comes back as `None` and gets attached to the left. No special case needed.

We visit each node once, so O(n) time. The space is the depth of the calls, which is the height of the tree: small when the tree is bushy, n when it’s really a long stick.

*Is there another way?* Keep a list of nodes to visit. Take one, swap its children, add them to the list, repeat until it’s empty. Same work, no recursion, and handy if you’re worried about a stick a million nodes tall.

There’s a well-known story of a programmer whose software was used all over the industry and who was turned down after failing to do this on a whiteboard. Draw the picture first. The picture does most of the work.

**What people call it:** tree recursion (depth-first search).
