---
title: Notification System
group: 3
---

*“Design a system that sends notifications: push, SMS and email. Many teams in the company will use it.”*

## Understand the problem

*What is the unknown?* It isn’t how to send an SMS. Other companies do that for you. You’re building the part that decides *who gets what, on which channel, when, and at most how often*.

Ask:

- What kinds are there? A login code and a “we miss you” have nothing in common except the phone they land on.
- How fast must they be?
- Can people switch them off, by type and by channel?
- What if one gets sent twice? What if one is lost?

> Rank these by how bad they are: a login code that’s two minutes late, a sales message that never arrives, a sales message that arrives four times, one that arrives at 3 a.m.

My order: the late code (somebody’s locked out), then 3 a.m., then four times, then the lost one, which nobody will ever know about. So “never lose anything” is the wrong goal for half of the traffic. Different kinds, different promises.

Numbers: 50 million a day is 600 a second on average. But marketing presses one button and wants 10 million out by ten o’clock. So the load is spikes, and the average tells you almost nothing.

## Devise a plan

*Try the plain plan.* Each team calls the SMS company directly. Soon there are six copies of the retry logic, nobody respects the opt-outs, and one evening three teams each send a customer their “just one” message. So there’s one service, and everybody goes through it.

Next: call the provider while the team waits? The provider will be slow some day, and then the checkout page waits for an SMS company. So take the request, save it, say “accepted”, and do the rest later. A queue again.

> One queue for everything? Imagine the 10 million sales messages arriving just before someone’s login code.

The code stands in line behind 10 million adverts. So separate them. A queue per channel, because an email provider’s bad day shouldn’t delay SMS. And within each channel a fast lane for urgent things, with its own workers that nobody else may borrow.

## Carry it out

```flow
Team’s service -(send, with key)-> Notification API -> Saved request
Saved request -> Decide: preferences, quiet hours, limits -> Channel queues (urgent / normal)
Channel queues (urgent / normal) -> Senders -> APNs / FCM / SMS / email
APNs / FCM / SMS / email -(delivered, bounced)-> Status and clean-up
```

**Deciding** comes in the middle, and the order matters. Is it allowed at all (opt-outs, and the law)? Is it night where this person lives? Have they had enough today? Then fill in the template in their language and pick a channel. Urgent codes skip the quiet hours, but they don’t skip opt-outs that the law requires.

Here’s the bit that stops duplicates and copes with failure:

```python
def deliver(message, provider, store, max_tries=4):
    if not store.claim(message["key"]):
        return "already handled"
    for attempt in range(max_tries):
        result = provider.send(message)
        if result == "ok":
            store.finish(message["key"], "sent")
            return "sent"
        if result == "bad address":
            store.finish(message["key"], "dead address")
            return "dead address"
        provider.wait(2 ** attempt)
    store.finish(message["key"], "gave up")
    return "gave up"
```

Three things to say about it.

The *key* comes from the caller, for example `booking-8841-confirmed`. If their code retries, it’s the same key and we recognise it. `claim` must be a single step in the database: “insert if it doesn’t exist”.

*Not all failures are alike.* A timeout deserves another try, with longer and longer waits, plus a little randomness so that a thousand workers don’t all come back in the same second. A dead address doesn’t deserve anything. Retrying it is rude, and email providers will start treating you as a spammer.

*It can still go wrong.* If the worker dies after the provider accepted the message and before we noted it down, we don’t know what happened. Claims therefore need a time limit, after which someone else may try. That may send it twice. For a login code, that’s the right choice. For marketing, let it go. You knew this from the previous design: at least once, or at most once, but choose.

**The 10 million.** Don’t put them all in the queue at once. A campaign is one row, and a worker walks through the audience in chunks, at a speed the providers and *our own site* can handle. A push to 10 million people brings back a million visitors. Warn whoever runs the home page.

## Look back

- **The SMS provider goes down.** Have a second one. After a run of failures, stop calling the first for a minute, use the other, then try the first again gently.
- **Workers die.** Messages stay in the queue and others pick them up.
- **An old message comes unstuck.** A login code from forty minutes ago is worse than none. Give each message a time after which it’s thrown away.
- **Someone sends a test to everybody.** It happens to all of us. Large audiences need a second person’s approval, and there must be a stop button that works in seconds. Offer this one yourself. It shows that you’ve been there.

*How do you know it’s working?* “Sent” only means that the provider took it. Watch delivered and opened, by country and by phone operator. A drop in a single country is usually an operator’s filter, and no server will report an error.

**At ten times the load?** Workers and queues scale by adding more. The providers’ limits don’t, so negotiate them, and spread big campaigns over time.

**Moving to it?** One team at a time, starting with the least important messages. Get the opt-outs across *first*. Sending to someone who’s unsubscribed is the one mistake that you’ll hear about from a lawyer.

**What does it cost?** SMS, by a long way. It costs far more per message than push, which is practically free. So “push first, and SMS only if it isn’t seen within a minute” may save more money than all your clever engineering.
