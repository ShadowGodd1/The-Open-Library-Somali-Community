import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import BrowsePage from '../browse/page';

// Mock the fetch function
global.fetch = jest.fn(() =>
  Promise.resolve({
    ok: true,
    json: () => Promise.resolve({
      success: true,
      data: {
        materials: [
          {
            id: '1',
            title: 'Test Book',
            author: 'Test Author',
            thumbnail_url: 'https://example.com/image.jpg',
            categories: ['Books', 'Education'],
            description: 'A test book description.'
          }
        ]
      }
    })
  })
);

// Mock the MainLayout component
jest.mock('../../components/main-layout', () => {
  return {
    __esModule: true,
    default: ({ children }) => <div data-testid="main-layout">{children}</div>
  };
});

describe('BrowsePage Component', () => {
  beforeEach(() => {
    fetch.mockClear();
  });

  it('renders the browse page with title and search input', async () => {
    render(<BrowsePage />);
    
    // Check if title is present
    expect(screen.getByText('Browse Library')).toBeInTheDocument();
    
    // Check if search input is present
    expect(screen.getByPlaceholderText('Search for books, manuscripts, or audio...')).toBeInTheDocument();
    
    // Check if categories are present
    expect(screen.getByText('Categories')).toBeInTheDocument();
    expect(screen.getByText('Books')).toBeInTheDocument();
    expect(screen.getByText('Manuscripts')).toBeInTheDocument();
    expect(screen.getByText('Audio')).toBeInTheDocument();
    expect(screen.getByText('Research')).toBeInTheDocument();
  });

  it('fetches and displays materials', async () => {
    render(<BrowsePage />);
    
    // Initially shows loading state
    expect(screen.getByRole('status')).toBeInTheDocument();
    
    // Wait for materials to load
    await waitFor(() => {
      expect(screen.getByText('Test Book')).toBeInTheDocument();
    });
    
    // Check if material details are displayed
    expect(screen.getByText('Test Author')).toBeInTheDocument();
    expect(screen.getByText('A test book description.')).toBeInTheDocument();
    
    // Check if API was called correctly
    expect(fetch).toHaveBeenCalledWith('/api/list-materials', expect.any(Object));
  });

  it('handles API errors gracefully', async () => {
    // Mock a failed API response
    fetch.mockImplementationOnce(() =>
      Promise.resolve({
        ok: false,
        json: () => Promise.resolve({
          success: false,
          error: 'Failed to fetch materials'
        })
      })
    );
    
    render(<BrowsePage />);
    
    // Wait for error message to appear
    await waitFor(() => {
      expect(screen.getByText('Failed to fetch materials')).toBeInTheDocument();
    });
  });
});
