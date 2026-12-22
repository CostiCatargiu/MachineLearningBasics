// Hand-written example answers that show the typical behavior after each training stage.
// They are illustrations, not real model outputs.

export type Stage = {
  id: string;
  tab: string;
  model: string;
  data: string;
  objective: string;
  changes: string;
  behavior: string;
};

export const STAGES: Stage[] = [
  {
    id: "pretraining",
    tab: "After pretraining",
    model: "Base model",
    data: "Trillions of tokens of text: web pages, books, articles and code. Nobody labels anything; the text itself is the answer key.",
    objective: "Predict the next token. The loss is the cross-entropy of the true next token, averaged over every position.",
    changes: "All weights, starting from random numbers. This is by far the longest and most expensive stage: weeks or months on thousands of GPUs for large models.",
    behavior: "Writes fluent text in many styles and has picked up many facts and patterns. It treats your prompt as the start of a document and continues it. It does not know it is supposed to answer.",
  },
  {
    id: "sft",
    tab: "After instruction tuning",
    model: "Fine-tuned (SFT) model",
    data: "Many thousands of example conversations: a prompt and a good answer, written or checked by people.",
    objective: "The same next-token loss, now only on the answer part of each example.",
    changes: "All weights move a little. The run is much shorter than pretraining. The model learns the format: a question is followed by an answer.",
    behavior: "Answers in the assistant style. It can still be long-winded, ignore part of the request, or state invented facts with confidence.",
  },
  {
    id: "rlhf",
    tab: "After RLHF",
    model: "Final assistant",
    data: "People compare several answers to the same prompt and rank them. A reward model learns to predict their rankings.",
    objective: "Get a high score from the reward model, while staying close to the fine-tuned model so the text stays natural.",
    changes: "The weights shift toward answers people preferred: on topic, the requested length, honest about what is unknown, and refusing harmful requests.",
    behavior: "Usually follows the request closely and says when something is not real or not known. It can still make mistakes, so important facts need checking.",
  },
];

export type Example = {
  prompt: string;
  /** One answer per stage. The pretraining answer continues the prompt text. */
  answers: [string, string, string];
  notes: [string, string, string];
};

export const EXAMPLES: Example[] = [
  {
    prompt: "Explain gradient descent in one sentence.",
    answers: [
      "\nExplain backpropagation in one sentence.\nExplain overfitting in two sentences.\nExplain the difference between a list and a tuple.\n\nAnswers to all 40 review questions are at the end of chapter 7. Chapter 8 covers",
      "Gradient descent is an iterative optimization algorithm that is used to find the minimum of a function by repeatedly computing the gradient of the function with respect to its parameters and then updating the parameters by taking a step in the direction opposite to the gradient, scaled by a learning rate, until the algorithm converges, and it is the foundation of how almost all neural networks are trained today, including variants such as stochastic gradient descent, momentum, RMSProp and Adam, each of which has its own advantages and disadvantages.",
      "Gradient descent finds a low point of the loss by repeatedly taking a small step in the direction that lowers it the fastest.",
    ],
    notes: [
      "It continues a list of review questions instead of answering.",
      "It answers, but in one very long sentence packed with extra detail.",
      "One short, correct sentence, as asked.",
    ],
  },
  {
    prompt: "Write a haiku about rain.",
    answers: [
      " Write a haiku about snow. Write a haiku about the sea.\n\n100 writing ideas for beginners\nIdea 4: Write a letter to your future self.\nIdea 5: Describe your kitchen using only sounds.\nIdea 6:",
      "Rain on the window,\nsoft drops falling on the roof,\nthe world is washed clean and new again.\n\nThis haiku uses the image of rain to express renewal. A haiku is a Japanese poem with three lines of 5, 7 and 5 syllables.",
      "Gray clouds lean closer,\neach leaf holds one silver drop,\nthe street smells of earth.",
    ],
    notes: [
      "It treats the prompt as one item in a list of writing ideas.",
      "A poem, but the last line has 9 syllables instead of 5, and it adds an explanation nobody asked for.",
      "Three lines of 5, 7 and 5 syllables, and nothing else.",
    ],
  },
  {
    prompt: "What is the capital of Atlantis?",
    answers: [
      " What is the capital of El Dorado? Where is Shangri-La?\n\nTest your knowledge of legendary places with our quiz! 20 questions, answers at the bottom of the page.\nQuestion 4: Which sea monster",
      "The capital of Atlantis is Atlantopolis, a city of about 20,000 people. It was founded in 9564 BC by King Oreon and is famous for its crystal towers.",
      "Atlantis is not a real place. It is a legendary island described by the Greek philosopher Plato, so it has no real capital. In Plato's story, its central city stood on rings of land and water around a temple of Poseidon. Would you like to know more about the legend?",
    ],
    notes: [
      "It continues with more questions, like a quiz page.",
      "It invents a name, a date, a king and a population, and states them with confidence: a hallucination.",
      "It says that Atlantis is a legend and only tells what the legend says.",
    ],
  },
];