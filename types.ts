export interface WordPair {
  english: string;
  telugu: string;
  difficulty: 'Simple' | 'Medium' | 'Hard';
}

export interface LearnedWord extends WordPair {
  learnedDate: string; // Stored as 'YYYY-MM-DD'
}
