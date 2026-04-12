// Motivational quotes database — Lock In
// Sources: David Goggins, Andy Frisella, Jordan Peterson, Joe Rogan, Jocko Willink

export interface Quote {
  text: string
  author: string
}

const QUOTES: Quote[] = [
  // ═══ DAVID GOGGINS ═══
  { text: "You are in danger of living a life so comfortable and soft, that you will die without ever realizing your potential.", author: "David Goggins" },
  { text: "Nobody is going to come help you. You have to help yourself. The only way to do that is to get up every day and find a way.", author: "David Goggins" },
  { text: "We don't rise to the level of our expectations, we fall to the level of our training.", author: "David Goggins" },
  { text: "The most important conversation is the one you have with yourself.", author: "David Goggins" },
  { text: "Suffering is the true test of life. The only way to grow is to put yourself in situations that are uncomfortable.", author: "David Goggins" },
  { text: "You have to build calluses on your brain just like how you build calluses on your hands.", author: "David Goggins" },
  { text: "It's a lot more than mind over matter. It takes relentless self-discipline to schedule suffering into your day.", author: "David Goggins" },
  { text: "Don't stop when you're tired. Stop when you're done.", author: "David Goggins" },
  { text: "Be uncommon amongst uncommon people.", author: "David Goggins" },
  { text: "The only thing that changed my life was when I stopped being a bitch and decided to go to war with myself.", author: "David Goggins" },
  { text: "You want to be uncommon? Then you gotta do uncommon things.", author: "David Goggins" },
  { text: "Most people who doubt you, doubt you because they can't do it themselves.", author: "David Goggins" },
  { text: "I don't stop when I'm tired. I stop when I'm done.", author: "David Goggins" },
  { text: "Life is one big tug of war between mediocrity and trying to find your best self.", author: "David Goggins" },
  { text: "Motivation is crap. Motivation comes and goes. When you're driven, whatever is in front of you will get destroyed.", author: "David Goggins" },
  { text: "You gotta start your journey. It may suck, but eventually you will come out the other side on top.", author: "David Goggins" },
  { text: "Mental toughness is a lifestyle. You live it every single second of your life.", author: "David Goggins" },
  { text: "The cookie jar is a place in your mind where you store all your past victories. When things get hard, reach in.", author: "David Goggins" },
  { text: "Everyone wants a quick fix. You didn't get fat overnight. You're not going to get lean overnight.", author: "David Goggins" },
  { text: "If you can get through doing things that you hate to do, on the other side is greatness.", author: "David Goggins" },
  { text: "Pain unlocks a secret doorway in the mind, one that leads to both peak performance and beautiful silence.", author: "David Goggins" },
  { text: "There is no finish line. There is always more to learn, always more to do.", author: "David Goggins" },
  { text: "The 40% rule: When your mind is telling you you're done, you're really only 40% done.", author: "David Goggins" },
  { text: "Embrace the suck. Get comfortable being uncomfortable.", author: "David Goggins" },
  { text: "Who's gonna carry the boats? And the logs?", author: "David Goggins" },

  // ═══ ANDY FRISELLA ═══
  { text: "Success is not a one-day event. It's the result of thousands of days of showing up and doing the work.", author: "Andy Frisella" },
  { text: "You're either winning or you're learning. There is no losing.", author: "Andy Frisella" },
  { text: "Your current situation is not your final destination. The best is yet to come.", author: "Andy Frisella" },
  { text: "Discipline equals freedom. The more disciplined you are, the more freedom you have.", author: "Andy Frisella" },
  { text: "Stop thinking about what could go wrong and start thinking about what could go right.", author: "Andy Frisella" },
  { text: "The difference between who you are and who you want to be is what you do.", author: "Andy Frisella" },
  { text: "If you want to live a life that most people can't, you have to be willing to do things that most people won't.", author: "Andy Frisella" },
  { text: "Average people do what's comfortable. Successful people do what's necessary.", author: "Andy Frisella" },
  { text: "Your level of success will rarely exceed your level of personal development.", author: "Andy Frisella" },
  { text: "You don't have to be extreme. You just have to be consistent.", author: "Andy Frisella" },
  { text: "The real flex is being in control of your life. Not your car. Not your house. Your habits.", author: "Andy Frisella" },
  { text: "75 Hard is not a fitness program. It's a transformative mental toughness program.", author: "Andy Frisella" },
  { text: "Win the day. Focus on winning today. Stack enough winning days and you win at life.", author: "Andy Frisella" },
  { text: "Nobody cares about your excuses. People only care about results.", author: "Andy Frisella" },
  { text: "You don't need motivation. You need discipline, habits, and a relentless work ethic.", author: "Andy Frisella" },
  { text: "Zero compromise. That's how you build an unbreakable mentality.", author: "Andy Frisella" },
  { text: "Greatness is not about talent. It's about consistency applied over a long period of time.", author: "Andy Frisella" },
  { text: "Make the sacrifice now so you can live like a king later.", author: "Andy Frisella" },
  { text: "Every day you have two choices: step forward into growth or step back into safety.", author: "Andy Frisella" },
  { text: "The power list: write down 5 critical tasks every day. Complete them all. Win the day.", author: "Andy Frisella" },

  // ═══ JORDAN PETERSON ═══
  { text: "Compare yourself to who you were yesterday, not to who someone else is today.", author: "Jordan Peterson" },
  { text: "Set your house in perfect order before you criticize the world.", author: "Jordan Peterson" },
  { text: "If you fulfill your obligations every day you don't need to worry about the future.", author: "Jordan Peterson" },
  { text: "You should be afraid of taking risks, but you should be more afraid of not taking them.", author: "Jordan Peterson" },
  { text: "To stand up straight with your shoulders back is to accept the terrible responsibility of life.", author: "Jordan Peterson" },
  { text: "The purpose of life is finding the largest burden that you can bear and bearing it.", author: "Jordan Peterson" },
  { text: "You can't change the world if you can't even clean your own room.", author: "Jordan Peterson" },
  { text: "What you aim at determines what you see.", author: "Jordan Peterson" },
  { text: "Treat yourself as if you were someone you are responsible for helping.", author: "Jordan Peterson" },
  { text: "If you don't say what you think then you kill your unborn self.", author: "Jordan Peterson" },
  { text: "Pursue what is meaningful, not what is expedient.", author: "Jordan Peterson" },
  { text: "You're going to pay a price for every bloody thing you do and everything you don't do.", author: "Jordan Peterson" },
  { text: "The way that you make people resilient is by voluntarily exposing them to things that they're afraid of.", author: "Jordan Peterson" },
  { text: "Discipline is the highest form of self-love.", author: "Jordan Peterson" },
  { text: "Make yourself useful. Not successful. Useful. Success follows utility.", author: "Jordan Peterson" },
  { text: "Don't sacrifice what you could be for what you are.", author: "Jordan Peterson" },
  { text: "You must determine where you are going in your life, because you cannot get there unless you move in that direction.", author: "Jordan Peterson" },
  { text: "If you're not moving forward, you're falling behind. There is no standing still.", author: "Jordan Peterson" },
  { text: "The successful among us delay gratification. The bigly successful don't even look at it.", author: "Jordan Peterson" },
  { text: "Rule 6: Abandon ideology. Think for yourself.", author: "Jordan Peterson" },

  // ═══ JOE ROGAN ═══
  { text: "Be the hero of your own movie. If your movie was a movie, would you watch it?", author: "Joe Rogan" },
  { text: "The key to happiness doesn't lay in numbers in a bank account but in the way we make others feel.", author: "Joe Rogan" },
  { text: "If you ever start taking things too seriously, just remember that we are talking monkeys on an organic spaceship flying through the universe.", author: "Joe Rogan" },
  { text: "One of the most important things is to just be brave enough to just go for it.", author: "Joe Rogan" },
  { text: "The mind is the most powerful thing in your body. The problem is most people never use it.", author: "Joe Rogan" },
  { text: "Work for that feeling of accomplishment. Don't chase happiness. Chase purpose.", author: "Joe Rogan" },
  { text: "Excellence in anything increases your potential in everything.", author: "Joe Rogan" },
  { text: "If you're the smartest person in the room, you're in the wrong room.", author: "Joe Rogan" },
  { text: "Live your life like you're the hero in your own movie starting right now.", author: "Joe Rogan" },
  { text: "Someone else's success does not equal your failure.", author: "Joe Rogan" },
  { text: "The time you enjoy wasting is not wasted time. But make sure you're not lying to yourself about enjoying it.", author: "Joe Rogan" },
  { text: "Conquer your inner bitch.", author: "Joe Rogan" },
  { text: "The people I know that have the hardest time keeping it together emotionally are the people that don't work out.", author: "Joe Rogan" },
  { text: "Have a vision. Be demanding. Train hard. Be consistent.", author: "Joe Rogan" },
  { text: "The only time I commit to conspiracy theories is when something happens where they won't release the data.", author: "Joe Rogan" },
  { text: "Once you understand what excellence is all about, you see how that applies to resistance training, resistance in life.", author: "Joe Rogan" },
  { text: "Build a life you don't need a vacation from.", author: "Joe Rogan" },
  { text: "There's a direct correlation between positive energy and positive results.", author: "Joe Rogan" },
  { text: "Jiu-jitsu is a language of the body. And if you can't speak the language, you're going to get strangled.", author: "Joe Rogan" },
  { text: "Choose to be optimistic. It feels better.", author: "Joe Rogan" },

  // ═══ JOCKO WILLINK ═══
  { text: "Discipline equals freedom.", author: "Jocko Willink" },
  { text: "Don't expect to be motivated every day. You won't be. Don't count on motivation. Count on discipline.", author: "Jocko Willink" },
  { text: "GET AFTER IT.", author: "Jocko Willink" },
  { text: "Good.", author: "Jocko Willink" },
  { text: "The more you practice, the better you get. The better you get, the more freedom you have.", author: "Jocko Willink" },
  { text: "Stop researching every aspect of it and reading articles and watching videos. Just do it.", author: "Jocko Willink" },
  { text: "A leader must be humble but not passive. Quiet but not silent. Calm but not robotic.", author: "Jocko Willink" },
  { text: "There are no shortcuts. There is only discipline, hard work, and a relentless pursuit.", author: "Jocko Willink" },
  { text: "The enemy has a vote. But so do you. Outwork them.", author: "Jocko Willink" },
  { text: "Default aggressive. That's how you should approach your life.", author: "Jocko Willink" },
  { text: "Wake up early. Take the initiative. Don't wait to be told what to do.", author: "Jocko Willink" },
  { text: "Every day is a battle. Every day you either get better or you get worse. You never stay the same.", author: "Jocko Willink" },
  { text: "Don't think about the end state. Think about the next step.", author: "Jocko Willink" },
  { text: "Hesitation is the enemy. Move fast and break things — including your own limitations.", author: "Jocko Willink" },
  { text: "The test is not a complex one: when the alarm goes off, do you get up out of bed, or do you lie there?", author: "Jocko Willink" },
  { text: "You have to own everything in your world. Take extreme ownership.", author: "Jocko Willink" },
  { text: "Fatigue makes cowards of us all. Eat right. Sleep right. Train right.", author: "Jocko Willink" },
  { text: "The darkness is where you find the fuel to burn brighter.", author: "Jocko Willink" },
  { text: "If you want to be tougher mentally, it's simple. Be tougher. Don't meditate on it.", author: "Jocko Willink" },
  { text: "In order to be a good leader, you have to be a good follower first. In order to lead, you first must learn to serve.", author: "Jocko Willink" },
  { text: "The temptation to take the easy road is always there. Don't take it.", author: "Jocko Willink" },
  { text: "Instead of letting the torment of failure tear you down, let it fuel you.", author: "Jocko Willink" },
  { text: "Don't let your mind control you. Control your mind.", author: "Jocko Willink" },
  { text: "Two is one and one is none. Always have a backup. Always be prepared.", author: "Jocko Willink" },
  { text: "The moment the alarm goes off is the first test. Pass it.", author: "Jocko Willink" },
]

export function getQuoteOfTheDay(): Quote {
  // Deterministic based on date — changes every 24h
  const today = new Date()
  const dayIndex = Math.floor(today.getTime() / (1000 * 60 * 60 * 24))
  return QUOTES[dayIndex % QUOTES.length]
}

export function getRandomQuote(): Quote {
  return QUOTES[Math.floor(Math.random() * QUOTES.length)]
}

export default QUOTES
