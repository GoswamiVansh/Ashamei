export type ImpactPillar = "Environmental" | "Social" | "Governance";

export enum PostStatus {
  All = "all",
  Draft = "draft",
  Archived = "archived",
  Pending = "pending",
  Approved = "approved",
  Rejected = "rejected",
  Deleted = "deleted",
}

export interface BlogPost {
  _id: string;
  title: string;
  slug: string;
  category: string;
  impactPillar: ImpactPillar;
  content: string;
  excerpt?: string;
  createdAt: string;
  updatedAt: string;
  featuredImage?: string | { url: string; key?: string };
  attachments?: { key: string; name: string; size: number }[];
  tags: string[];
  isFeatured: boolean;
  status: PostStatus;
  metaDescription?: string;
  author: {
    _id: string;
    fullname: string;
    picture?: string;
  };
  likes?: string[];
  comments?: {
    _id: string;
    user: {
      _id: string;
      fullname: string;
      picture?: string;
    };
    text: string;
    createdAt: string;
  }[];
  totalLikes: number;
  totalComments: number;
  isLiked: boolean;
  readTime?: string;
}

export interface CategoryData {
  id: string;
  name: string;
  description: string;
  color: string;
  count?: number;
}
