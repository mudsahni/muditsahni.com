---
title: News Feed
group: 4
---

*“Design the home feed of a social network. You open the app and see recent posts from the people you follow.”*

## Understand the problem

*What is the unknown?* One list, for one person, right now.

*What is the condition?* Ask:

- Newest first, or ranked by interest?
- How many people does someone follow? And how many followers can somebody have? They sound like the same question. They really aren’t.
- If I post something, how soon must my friends see it? And how soon must *I* see it?
- Pictures and video?

> The average person has 200 followers. The most popular has 100 million. Which number matters more for the design?

Both, for different parts, and that’s the secret of the question.

Numbers: 200 million people a day, each opening the feed ten times. That’s about 23,000 reads a second, maybe 100,000 at peak. A tenth of them post once a day: around 230 posts a second. So we read a hundred times more than we write.

As for real figures, Twitter once described [300,000 timeline reads a second against 6,000 writes](https://highscalability.com/the-architecture-twitter-uses-to-deal-with-150m-active-users/).

## Devise a plan

**Plan one: gather when asked.** When I open the app, look up the 200 people I follow, take the recent posts from each, merge them by time. (You’ve written that merge.) Posting costs nothing. Reading costs 200 lookups, 100,000 times a second.

**Plan two: deliver when posted.** Everyone has a letterbox. When I post, put a note in the box of each of my followers. Reading is now a single lookup. Posting costs as many writes as I’ve got followers.

> We read a hundred times more than we write. Which plan does that favour? And what happens to it when the person with 100 million followers says good morning?

Reading should be cheap, so letterboxes. For ordinary people it’s excellent: 230 posts a second × 200 followers is 46,000 small writes a second, and that’s manageable. Then the celebrity posts, and it’s 100 million writes for “good morning”. By the time the last box is filled, it’s afternoon.

*Can you combine them?* Plan two is bad for a few people. Plan one is bad when you follow many. So deliver ordinary people’s posts to the letterboxes. For the few with enormous followings don’t deliver at all. When I open the app, take my letterbox and merge in the latest posts from the handful of celebrities I follow. That’s one lookup plus a few, and those few are the same for everyone, so they sit in a cache.

Twitter reached the same conclusion, and that write-up says it saved tens of percent of computing.

## Carry it out

```flow
Author -> Post service -> Posts store
Post service -(new post)-> Queue -> Fan-out workers -> Letterboxes (Redis)
Reader -> Feed service -> Letterboxes (Redis)
Feed service -(famous people)-> Recent posts by author
Feed service -(fill in the ids)-> Posts cache
```

A letterbox holds *ids*, not posts. If the text were copied into 200 boxes, correcting a typo would mean 200 corrections. With ids, there’s one copy, and we fetch the texts at the end, all at once, from a cache.

Keep the last 800 or so. Hardly anyone scrolls that far, and if they do, use plan one for the rest.

```python
from heapq import merge
from itertools import islice

def home_feed(reader, letterbox, recent_by, famous, follows, hidden, limit=20):
    delivered = letterbox[reader]
    fetched = [recent_by[author] for author in follows[reader] if author in famous]
    newest_first = merge(delivered, *fetched, reverse=True)
    visible = (post for post in newest_first if post[1] not in hidden[reader])
    return list(islice(visible, limit))
```

Each post here is a pair, time and author. Every list is already sorted, so the merge only does as much work as it needs for twenty.

Look at `hidden`. If I block someone, their old posts are still in my letterbox. Cleaning up all the boxes is slow, so we filter when reading. The same goes for deleted posts. *Deliver generously, check at the door.*

**Don’t use page numbers.** “Page 2” means positions 21 to 40, and while I read page 1, three new posts arrive and push everything down. I’d see three posts again. Ask for “20 posts older than this one”.

**My own post** has to show up for me immediately, even if the workers are busy. Merge my own latest posts in, just as for a celebrity. People forgive a friend’s post that’s late. They don’t forgive their own vanishing, they post it again.

**Ranking**, if they want it, fits between gathering and showing. Collect 500 candidates cheaply, give each a score, show the best 20. If the ranking service is slow, show them by time. A slightly dull feed beats a spinner.

## Look back

- **We lose a Redis machine.** The letterboxes are a convenience and not the truth. Rebuild from the posts store with plan one, for people who actually turn up. Keep a copy so that it’s rare.
- **The fan-out falls behind.** Feeds are a bit old. Nobody’s hurt. Watch the age of the oldest item in the queue.
- **Someone becomes famous overnight.** The threshold must be checked continuously, not set by hand. And it shouldn’t be only a count: 500,000 followers of whom few are active may be cheaper to deliver.
- **Someone hasn’t opened the app since spring.** Don’t deliver to them. Build their feed if they return. This one rule can save an amazing share of the work.

**At ten times the load?** Letterboxes split neatly by reader. The posts cache has hot spots, since everyone wants the same viral post, so keep copies of the hottest.

**Changing from plan one to plan two on a live system?** Start delivering to letterboxes without reading them. Compare with what plan one produces for a sample of people. Then switch readers over, a few percent at a time.

**What does it cost?** 200 million letterboxes × 800 ids × 16 bytes is 2.5 TB of memory, and three times that with overheads and copies. Memory’s dear. Halve the length of the box, or skip people who’ve been away for a month, and see what it saves.

*Where will you meet this again?* Do the work when writing, or when reading? It comes up in every design with caches, indexes or reports. The answer’s usually “mostly one, and the other for the awkward few”.
