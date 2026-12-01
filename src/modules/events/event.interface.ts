export interface EventRecord {
  id: number;
  title: string;
  description: string;
  category: string;
  date: string | Date;
  location: string;
  total_seats: number;
  available_seats: number;
  price: string;
  organizer_id: number;
  created_at: string | Date;
  updated_at: string | Date;
}

export interface EventOrganizer {
  id: number;
  name: string;
  email: string;
}

export interface EventWithOrganizer extends EventRecord {
  organizer: EventOrganizer;
}

export interface CreateEventInput {
  title: string;
  description: string;
  category: string;
  date: string;
  location: string;
  total_seats: number;
  price: number;
}

export interface UpdateEventInput {
  title?: string | undefined;
  description?: string | undefined;
  category?: string | undefined;
  date?: string | undefined;
  location?: string | undefined;
  total_seats?: number | undefined;
  price?: number | undefined;
}
