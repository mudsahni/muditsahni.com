---
title: Chat System
group: 4
---

*“Design a chat app like WhatsApp or Slack. One-to-one and group messages.”*

## Understand the problem

*What is the unknown?* How to get a message from my phone to yours in about the time it takes you to look down.

Ask:

- How big are the groups? 50 friends and a channel of 100,000 people are two different problems.
- Do we need history on all devices, or does it live on the phone?
- “Delivered” and “read” ticks? “Online now”?
- End-to-end encrypted? Then the server can’t search or filter, and that rules out features. Better to know now.

*What is the condition that must never be broken?* Messages aren’t lost, they’re shown in a sensible order, and they aren’t shown twice.

> You and I both type at the same moment. Whose message was first? Does it matter which answer we give?

It hardly matters *which*. It matters that we both see the *same* one. That’s a much easier promise, so make that one.

Numbers: 50 million people connected at the busiest time, 40 messages per person a day for 100 million people. 4 billion a day is about 46,000 a second, 150,000 at peak. The messages are small. What’s unusual is having 50 million connections open, mostly saying nothing.

## Devise a plan

*What do you know already?* On the web, the client asks and the server answers. Here the server has news, and the client hasn’t asked.

You could ask every second: “anything new?” 50 million questions a second, and almost every answer is no. So keep a line open. With a WebSocket, both sides can speak at any time.

Now there’s a new problem. An ordinary web server is forgettable: any of them will do. But your phone’s connected to *one particular machine*. If I’m on machine 3 and you’re on machine 88, how does machine 3 know?

> What’s the smallest thing you’d need to write down?

A directory: this device → that machine. Look you up, send it there, it goes down your open line.

And if you’re in the mountains? Then there’s no line. So a message mustn’t depend on delivery. **Save it first, deliver it second.** When you’re back, your phone says “the last one I have in this conversation is number 412” and receives 413 onwards. The live line is an improvement in speed. The stored conversation is the truth.

Read that paragraph again and look what happened. Losing a delivery no longer matters. A machine crashing no longer matters. The phone catches up in the same way whether it was away for two seconds or two weeks. When one mechanism handles both the normal case and the disaster, you’re on the right track.

**Order** then follows. Give each conversation its own counter. The messages are 411, 412, 413. Everyone sorts by it. A gap means that something’s missing, so ask for it.

## Carry it out

```flow
Your phone -(open line)-> Connection server 3 -> Message service -> Messages store
Message service -(where are they?)-> Device directory
Message service -> Connection server 88 -(open line)-> My phone
Message service -(no open line)-> Push notification
```

The conversation, in miniature:

```python
class Conversation:
    def __init__(self):
        self.messages = []
        self.number_of = {}

    def send(self, client_id, text):
        if client_id not in self.number_of:
            self.messages.append(text)
            self.number_of[client_id] = len(self.messages)
        return self.number_of[client_id]

    def since(self, last_seen):
        return list(enumerate(self.messages[last_seen:], last_seen + 1))
```

`client_id` is made up by the phone before it sends anything. If the phone never hears back, it sends again with the same id and gets the same number. No doubles. `since` is the whole catch-up mechanism.

**Storage.** What do we always ask? “The latest messages in this conversation.” So keep a conversation’s messages together, in order. One conversation can go on for years and become huge, so split it by time as well. Discord [stores them just so](https://discord.com/blog/how-discord-stores-trillions-of-messages): the partition is the channel plus a window of time.

**Ticks.** Each device tells us the highest number it has received and the highest it has read. Two numbers per person per conversation, not one per message. “Read by Asha” is only `asha.read >= 413`.

**Groups.** For 50 people, send to each connection. For 100,000, don’t. Tell each connection server once, and let it pass the message on to the people it’s holding who have that channel open. The others find out when they look.

**Online now** is the greediest feature in the system. If each change is announced to all friends, then a train going through a tunnel produces a storm. Send a heartbeat every 30 seconds, and count someone as away after a minute of silence. Only tell people who are looking at that person’s chat right now. It’s allowed to be a bit wrong.

## Look back

- **A connection server dies with 100,000 people on it.** They all reconnect at once and knock over the next one. So wait a random few seconds before reconnecting, and longer each time. They catch up with `since`, and nothing’s lost.
- **The directory is out of date.** We send to a machine you’ve left. It says “not here”. The message is saved anyway, so a push goes out and you catch up.
- **Everybody opens the same busy channel.** Thousands of identical reads hit one partition. Discord put a service in front that notices when the same thing is already being fetched, and lets everyone share the one answer. It’s easy to add and helps enormously.
- **You release a new version.** Restarting connection servers disconnects everyone. Drain them slowly, a few at a time. Release them rarely, and keep the logic that changes often somewhere else.

**At ten times the load?** 500 million connections. If a machine holds 100,000, that’s 5,000 machines, and the memory per connection is suddenly the most important number in the company.

**Moving the message history to a new database?** Discord’s story again: write new messages to both, copy the old ones in the background, compare a small share of real reads, switch. Their copying stalled at 99.9999%, on a clump of old deleted data. Plan for the last bit to take as long as everything before it.

**What does it cost?** Connection servers, and storage that only grows. Pictures and videos are bigger than all the text put together, so they go to object storage and travel outside this system. Only the link is a message.

*Have you seen it before?* Store first, deliver second, and let the receiver say where they are up to. It’s the bookmark from the message queue, in your pocket.
