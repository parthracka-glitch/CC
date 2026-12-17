const { mongoose } = require("../config/db");

const blogPostSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    excerpt: { type: String, default: "", trim: true },
    content: { type: String, required: true },
    coverImage: { type: String, default: "assets/images/banners/twilight-road.webp" },
    imageAlt: { type: String, default: "", trim: true },
    category: { type: String, default: "Goa Travel Guide", trim: true },
    authorName: { type: String, default: "The Car Castle Goa", trim: true },
    focusKeyword: { type: String, default: "", trim: true },
    secondaryKeywords: { type: String, default: "", trim: true },
    metaTitle: { type: String, default: "", trim: true },
    metaDescription: { type: String, default: "", trim: true },
    canonicalUrl: { type: String, default: "", trim: true },
    published: { type: Boolean, default: false },
    publishedAt: { type: Date, default: null }
  },
  {
    collection: "blog_posts",
    timestamps: true
  }
);

blogPostSchema.index({ published: 1, publishedAt: -1 });

module.exports = mongoose.model("BlogPost", blogPostSchema);
