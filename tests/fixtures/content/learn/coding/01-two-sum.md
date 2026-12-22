---
title: Two Sum
group: 1
level: Easy
link: https://leetcode.com/problems/two-sum/
---

You’re given a list of whole numbers and a target. Somewhere in the list are two different positions whose numbers add up to the target. Return those two positions, in any order. There is always exactly one answer.

```text
nums = [2, 7, 11, 15], target = 9   →  [0, 1]
nums = [3, 2, 4],      target = 6   →  [1, 2]
nums = [3, 3],         target = 6   →  [0, 1]
```

## Understand the problem

*What is the unknown?* Two positions. Positions, mind you, and not the numbers sitting in them. Plenty of people return `[2, 7]` and then stare at the red error for a minute.

*What are the data?* A list and a target. Nobody said the list is sorted. Nobody said the numbers are positive, or that they’re all different.

*What is the condition?* The two numbers add up to the target, and they come from two different positions.

Look at the second example. The target is 6 and there’s a 3 at the front. Could you use that 3 twice? You can’t, because it’s one position. In the third example you can use two 3s, because there really are two.

> Do the first example by hand, slowly. What did your eyes do after they landed on the 2?

## Devise a plan

Start with the plan that obviously works: try every pair. Take the first number, add it to each of the others, then take the second number, and so on. With 10 numbers that’s 45 pairs. With 10,000 it’s about 50 million. It’s correct, it’s slow, and it’s worth saying out loud in an interview because it proves you understood the question.

Now watch yourself do it by hand. You see the 2, and you don’t think “let me add this to everything”. You think “I need a 7”. That’s a much better question. Once you’re holding one number, the other is no longer a mystery. It has to be `target - number`.

So the slow part is only this: *is there a 7 in the list, and where?* Walking the whole list to find out costs you a full pass every time.

> Picture a party where every guest needs one specific partner. How would you run the door so that nobody has to walk around the room asking?

You’d keep a guest book. When someone arrives, look up the partner they need. If that person has already signed in, you’re done. If not, the new arrival signs the book and waits. Everyone gets checked once, on the way in.

In code, a book that you can look things up in instantly is a dictionary. It maps each number we’ve met to the position where we met it.

## Carry it out

One walk through the list. At each number, ask the book about its partner first, and only then write the number down.

```python
def two_sum(nums, target):
    seen = {}
    for i, num in enumerate(nums):
        partner = target - num
        if partner in seen:
            return [seen[partner], i]
        seen[num] = i
```

*Can you see clearly that each step is correct?* The one to be suspicious of is the order of the last two lines. Suppose we signed the guest in before asking about the partner. With `[3, 2, 4]` and a target of 6, the 3 would sign in, look for a 3, find itself and leave happily with nobody. Checking first makes that impossible, because the book only ever holds people who arrived earlier.

And we can’t miss the answer. Of the two winning positions one comes second, and by the time we reach it the first is already in the book.

## Look back

*Can you check the result?* Run `[3, 3]` with target 6. The first 3 finds an empty book and signs in. The second 3 finds the first. You get `[0, 1]`, as you should.

The time is one pass, O(n). The space is O(n) too, since on a bad day the whole list ends up in the book. We bought speed with memory, which is the oldest trade in computing.

*Can you use the method for some other problem?* The useful habit here is turning “find two things that fit together” into “I have this one, so what exactly am I missing?” Whenever you catch yourself writing a loop inside a loop, ask whether the inner loop is just looking something up.

One to chew on: what would you do differently if the list arrived sorted and you weren’t allowed any extra memory?

**What people call it:** hash map.
