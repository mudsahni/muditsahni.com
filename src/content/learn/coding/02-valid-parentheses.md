---
title: Valid Parentheses
group: 1
level: Easy
link: https://leetcode.com/problems/valid-parentheses/
---

You’re given a string made only of the characters `( ) [ ] { }`. Decide whether it is properly closed: every opening bracket is closed by the same kind of bracket, and things are closed in the right order.

```text
"()[]{}"   →  True
"{[()]}"   →  True
"(]"       →  False
"([)]"     →  False
```

## Understand the problem

*What is the condition?* It has more parts than it first appears, so let’s separate them, as Pólya would insist.

- Every opener has a closer.
- Every closer has an opener, and the opener came first.
- They match in kind.
- They close in the right order.

That last one is where the problem lives. In `([)]` the counts are perfect: one of each, all present. It’s still wrong, because the round bracket tried to leave while the square one was still open inside it.

> Which of those four conditions would a simple count of brackets catch, and which would it miss?

Three strings to keep in your pocket: `"("`, which never closes, `")"`, which closes something that never opened, and `"([)]"`.

## Devise a plan

Counting nearly works. If there were only one kind of bracket you could keep a tally, up for open and down for closed, never below zero, zero at the end. *Here is a related problem, solved before. Could you use it?* Try one tally per kind. `([)]` passes all three tallies and breaks the plan. A tally knows how many are open. It has forgotten in which order.

So what do we need to remember? Read `{[(` with a finger and stop there. What are you allowed to see next? You may open something new, or you may close the round bracket. The square one has to wait. The curly one has to wait even longer.

At any moment, the only opener that matters is the most recent one that’s still open. Close it and the one before it becomes the one that matters.

That’s a pile of plates. You add to the top, you take from the top, and the bottom plate has no say in the matter until everything above it is gone. Programmers call the pile a stack.

> What should happen when a closer arrives and the pile is empty? And what does it mean if the string ends and there are still plates on the pile?

## Carry it out

Walk along the string. An opener goes on the pile. A closer must match whatever is on top, and takes it away.

```python
def is_valid(s):
    opener_for = {")": "(", "]": "[", "}": "{"}
    pile = []
    for ch in s:
        if ch not in opener_for:
            pile.append(ch)
        elif not pile or pile.pop() != opener_for[ch]:
            return False
    return not pile
```

The `elif` line does two checks and the order matters. `not pile` is asked first, so we never try to take a plate from an empty pile. If there is a plate, `pop` takes it and we compare.

The last line is the easy one to forget. `"((("` never triggers a single complaint inside the loop. The only evidence that something’s wrong is the pile left on the table.

## Look back

Run `([)]`. Pile: `(`, then `( [`. Now `)` arrives, the top is `[`, and that’s the end of it. False.

Each character goes on the pile once at most and comes off once at most, so the time is O(n). In the worst case, all openers, the pile holds everything, so the space is O(n).

A small free win: a string of odd length can’t possibly be balanced. Mention it if you like. It changes nothing about the cost.

*Where else would this work?* Anywhere the last thing started has to be the first thing finished. Nested HTML tags. The undo button. Functions calling functions. When a problem makes you say “the most recent one that’s still waiting”, reach for the pile.

**What people call it:** stack.
