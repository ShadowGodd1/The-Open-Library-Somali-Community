"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';

export default function CommentsSection({ materialId }) {
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [userRating, setUserRating] = useState(0);
  const [averageRating, setAverageRating] = useState(0);
  const [totalRatings, setTotalRatings] = useState(0);

  // Fetch comments and ratings
  useEffect(() => {
    async function fetchCommentsAndRatings() {
      try {
        setLoading(true);
        const response = await fetch(`/api/materials/comments?materialId=${materialId}`);
        const data = await response.json();

        if (response.ok) {
          setComments(data.data.comments);
          setAverageRating(data.data.averageRating);
          setTotalRatings(data.data.totalRatings);
          setUserRating(data.data.userRating || 0);
          setIsAuthenticated(data.data.isAuthenticated);
        } else {
          setError(data.error || 'Failed to fetch comments');
        }
      } catch (err) {
        setError('An error occurred while fetching comments');
      } finally {
        setLoading(false);
      }
    }

    if (materialId) {
      fetchCommentsAndRatings();
    }
  }, [materialId]);

  const handleCommentChange = (e) => {
    setNewComment(e.target.value);
  };

  const handleRatingChange = (newRating) => {
    setRating(newRating);
  };

  const handleRatingHover = (hoveredRating) => {
    setHoverRating(hoveredRating);
  };

  const handleRatingLeave = () => {
    setHoverRating(0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!isAuthenticated) {
      setError('You must be logged in to comment');
      return;
    }
    
    if (!newComment.trim() && rating === 0) {
      setError('Please add a comment or rating');
      return;
    }
    
    setSubmitting(true);
    setError(null);
    
    try {
      const response = await fetch('/api/materials/comments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          materialId,
          comment: newComment.trim() || undefined,
          rating: rating || undefined,
        }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        // Update comments list
        setComments(data.data.comments);
        setAverageRating(data.data.averageRating);
        setTotalRatings(data.data.totalRatings);
        setUserRating(data.data.userRating || 0);
        
        // Reset form
        setNewComment('');
        setRating(0);
      } else {
        setError(data.error || 'Failed to submit comment');
      }
    } catch (err) {
      setError('An error occurred while submitting your comment');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="mt-12 border-t pt-8">
      <h2 className="text-2xl font-semibold mb-6">Comments & Reviews</h2>
      
      {/* Average Rating Display */}
      <div className="flex items-center mb-6">
        <div className="flex items-center">
          {[1, 2, 3, 4, 5].map((star) => (
            <svg
              key={star}
              className={`w-6 h-6 ${
                star <= Math.round(averageRating) ? 'text-yellow-500' : 'text-gray-300'
              }`}
              fill="currentColor"
              viewBox="0 0 20 20"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
          ))}
        </div>
        <span className="ml-2 text-lg font-semibold">{averageRating.toFixed(1)}</span>
        <span className="ml-2 text-gray-600">({totalRatings} {totalRatings === 1 ? 'rating' : 'ratings'})</span>
      </div>
      
      {/* Comment Form */}
      {isAuthenticated ? (
        <form onSubmit={handleSubmit} className="mb-8 bg-gray-50 p-6 rounded-lg">
          <h3 className="text-lg font-semibold mb-4">Add Your Review</h3>
          
          {/* Rating Input */}
          <div className="mb-4">
            <label className="block text-gray-700 font-medium mb-2">Your Rating</label>
            <div className="flex">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => handleRatingChange(star)}
                  onMouseEnter={() => handleRatingHover(star)}
                  onMouseLeave={handleRatingLeave}
                  className="focus:outline-none"
                >
                  <svg
                    className={`w-8 h-8 ${
                      star <= (hoverRating || rating || userRating)
                        ? 'text-yellow-500'
                        : 'text-gray-300'
                    }`}
                    fill="currentColor"
                    viewBox="0 0 20 20"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                </button>
              ))}
              {(rating || userRating) > 0 && (
                <button
                  type="button"
                  onClick={() => handleRatingChange(0)}
                  className="ml-2 text-sm text-gray-500 hover:text-gray-700"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
          
          {/* Comment Input */}
          <div className="mb-4">
            <label htmlFor="comment" className="block text-gray-700 font-medium mb-2">
              Your Comment (optional)
            </label>
            <textarea
              id="comment"
              name="comment"
              rows="4"
              value={newComment}
              onChange={handleCommentChange}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Share your thoughts about this material..."
            ></textarea>
          </div>
          
          {error && (
            <div className="mb-4 text-red-500 text-sm">
              {error}
            </div>
          )}
          
          <button
            type="submit"
            disabled={submitting}
            className={`bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold ${
              submitting ? 'opacity-70 cursor-not-allowed' : 'hover:bg-blue-800'
            }`}
          >
            {submitting ? 'Submitting...' : 'Submit Review'}
          </button>
        </form>
      ) : (
        <div className="mb-8 bg-gray-50 p-6 rounded-lg text-center">
          <p className="text-gray-700 mb-4">
            You need to be logged in to leave a comment or rating.
          </p>
          <Link
            href="/login"
            className="bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-800"
          >
            Log In
          </Link>
        </div>
      )}
      
      {/* Comments List */}
      <div className="space-y-6">
        {loading ? (
          <div className="flex justify-center items-center h-32">
            <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-700"></div>
          </div>
        ) : comments.length === 0 ? (
          <div className="bg-gray-50 p-6 rounded-lg text-center">
            <p className="text-gray-700">
              No comments yet. Be the first to share your thoughts!
            </p>
          </div>
        ) : (
          comments.map((comment) => (
            <div key={comment._id} className="border-b pb-6">
              <div className="flex justify-between items-start">
                <div>
                  <div className="font-semibold">{comment.userName}</div>
                  <div className="text-gray-500 text-sm mb-2">
                    {formatDate(comment.createdAt)}
                  </div>
                </div>
                {comment.rating > 0 && (
                  <div className="flex">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <svg
                        key={star}
                        className={`w-5 h-5 ${
                          star <= comment.rating ? 'text-yellow-500' : 'text-gray-300'
                        }`}
                        fill="currentColor"
                        viewBox="0 0 20 20"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                    ))}
                  </div>
                )}
              </div>
              {comment.text && (
                <p className="text-gray-700 mt-2">{comment.text}</p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
