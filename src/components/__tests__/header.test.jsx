import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import Header from '../header';

// Mock usePathname
jest.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

describe('Header Component', () => {
  it('renders the header with logo and navigation', () => {
    render(<Header currentLang="en" setCurrentLang={() => {}} />);
    
    // Check if logo is present
    expect(screen.getByText('Open Library')).toBeInTheDocument();
    
    // Check if navigation links are present
    expect(screen.getByText('Home')).toBeInTheDocument();
    expect(screen.getByText('Browse')).toBeInTheDocument();
    expect(screen.getByText('Search')).toBeInTheDocument();
    expect(screen.getByText('Contribute')).toBeInTheDocument();
  });

  it('changes language when language buttons are clicked', () => {
    const setCurrentLang = jest.fn();
    render(<Header currentLang="en" setCurrentLang={setCurrentLang} />);
    
    // Click on Somali language button
    fireEvent.click(screen.getByText('Somali'));
    expect(setCurrentLang).toHaveBeenCalledWith('so');
    
    // Click on Arabic language button
    fireEvent.click(screen.getByText('عربي'));
    expect(setCurrentLang).toHaveBeenCalledWith('ar');
  });

  it('toggles mobile menu when menu button is clicked', () => {
    render(<Header currentLang="en" setCurrentLang={() => {}} />);
    
    // Mobile menu should not be visible initially
    expect(screen.queryByRole('navigation', { hidden: true })).not.toBeVisible();
    
    // Click on menu button
    const menuButton = screen.getByRole('button', { name: '' });
    fireEvent.click(menuButton);
    
    // Mobile menu should now be visible
    expect(screen.getByRole('navigation', { hidden: false })).toBeVisible();
    
    // Click again to close
    fireEvent.click(menuButton);
    
    // Mobile menu should be hidden again
    expect(screen.queryByRole('navigation', { hidden: true })).not.toBeVisible();
  });
});
