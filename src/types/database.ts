export type Database = {
  public: {
    Tables: {
      prompts: {
        Row: {
          id: string;
          title: string | null;
          positive_prompt: string | null;
          positive_prompt_ko: string | null;
          negative_prompt: string | null;
          negative_prompt_ko: string | null;
          tool: string | null;
          tags: string[] | null;
          notes: string | null;
          is_favorite: boolean;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["prompts"]["Row"], "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["prompts"]["Insert"]>;
      };
      prompt_images: {
        Row: {
          id: string;
          prompt_id: string;
          storage_path: string;
          sort_order: number;
        };
        Insert: Omit<Database["public"]["Tables"]["prompt_images"]["Row"], "id"> & {
          id?: string;
        };
        Update: Partial<Database["public"]["Tables"]["prompt_images"]["Insert"]>;
      };
      comp_cards: {
        Row: {
          id: string;
          model_name: string;
          agency: string | null;
          tags: string[] | null;
          notes: string | null;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["comp_cards"]["Row"], "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["comp_cards"]["Insert"]>;
      };
      comp_card_images: {
        Row: {
          id: string;
          comp_card_id: string;
          storage_path: string;
          sort_order: number;
        };
        Insert: Omit<Database["public"]["Tables"]["comp_card_images"]["Row"], "id"> & {
          id?: string;
        };
        Update: Partial<Database["public"]["Tables"]["comp_card_images"]["Insert"]>;
      };
      quick_prompts: {
        Row: {
          id: string;
          label: string;
          content: string;
          type: "positive" | "negative";
          tool: string | null;
          usage_count: number;
          created_at: string;
        };
        Insert: Omit<Database["public"]["Tables"]["quick_prompts"]["Row"], "id" | "created_at" | "usage_count"> & {
          id?: string;
          created_at?: string;
          usage_count?: number;
        };
        Update: Partial<Database["public"]["Tables"]["quick_prompts"]["Insert"]>;
      };
    };
  };
};

export type Prompt = Database["public"]["Tables"]["prompts"]["Row"];
export type PromptImage = Database["public"]["Tables"]["prompt_images"]["Row"];
export type CompCard = Database["public"]["Tables"]["comp_cards"]["Row"];
export type CompCardImage = Database["public"]["Tables"]["comp_card_images"]["Row"];
export type QuickPrompt = Database["public"]["Tables"]["quick_prompts"]["Row"];

export type PromptWithImages = Prompt & { images: PromptImage[] };
export type CompCardWithImages = CompCard & { images: CompCardImage[] };

export interface Note {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  is_pinned: boolean;
  created_at: string;
  updated_at: string;
}

export interface Storyboard {
  id: string;
  title: string;
  description: string;
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface ComfyModelEntry {
  id: string;
  type: "entry" | "group";
  name: string;
  color: string;
  role: string;
}

export interface ComfyModel {
  id: string;
  name: string;
  color: string;
  category: string;
  description: string;
  models_used: ComfyModelEntry[];
  tags: string[];
  created_at: string;
  updated_at: string;
}

export interface ComfyModelImage {
  id: string;
  model_id: string;
  storage_path: string;
  caption: string;
  sort_order: number;
}

export type ComfyModelWithImages = ComfyModel & { comfy_model_images: ComfyModelImage[] };

export interface StoryboardShot {
  id: string;
  storyboard_id: string;
  title: string;
  prompt: string;
  action: string;
  camera_notes: string;
  effects: string;
  sound: string;
  duration: string;
  sort_order: number;
  image_path: string;
  created_at: string;
}
