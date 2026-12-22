---
title: Same Tree
group: 3
level: Easy
link: https://leetcode.com/problems/same-tree/
---

You’re given the roots of two binary trees. Decide whether they’re identical: the same shape, with the same values in the same places.

```text
  1        1
 / \      / \
2   3    2   3      →  True

  1      1
 /        \
2          2        →  False
```

## Understand the problem

*What is the condition?* Two parts, shape and values. The second example has the same values in the same reading order and is still a no, because one 2 hangs on the left and the other on the right.

> If you listed each tree’s values from left to right and compared the lists, which wrong answers would you get?

The example above, for a start. Lists of values forget the empty spots, and the empty spots are half the information here.

## Devise a plan

Put the two drawings side by side, with a finger on each root. What must you check to be sure of these two trees?

The two nodes under your fingers have the same value. The left branches are the same tree. The right branches are the same tree. The last two are your original question again, only smaller, so hand them to a copy of yourself.

Then comes the end of the road. Your fingers may arrive at:

- two empty spots, which match,
- one empty spot and one node, which don’t,
- two nodes, which match if their values do and both branches do.

> Those three cases cover everything. Can you order them so that you never ask an empty spot for its value?

## Carry it out

```python
def is_same_tree(p, q):
    if not p and not q:
        return True
    if not p or not q:
        return False
    return (p.val == q.val
            and is_same_tree(p.left, q.left)
            and is_same_tree(p.right, q.right))
```

By the second `if` we know they’re not both empty. So if either is, exactly one is, and the shapes differ. By the third line both exist and it’s safe to ask for `val`.

`and` stops at the first `False`, so a mismatch near the top ends things early without exploring the rest.

## Look back

Two empty trees are the same. One empty and one not aren’t. Good.

Time is O(n) where n is the smaller tree, because we stop as soon as one runs out. Space is the height.

*Could you use the result?* Yes, twice over. To check whether a tree is a mirror image of itself, walk two fingers down it, but send one left whenever the other goes right. To check whether a small tree appears somewhere inside a big one, ask “same tree?” at each node of the big one.

Most tree questions send one finger for a walk. Remember that you’ve got two.

**What people call it:** recursion on two trees.
