import { LayoutGrid, ArrowRight, CalendarDays, Heart, Search, User, Package, PlusSquare, Inbox, Users, MapPin, Star } from 'lucide-react';

export const navItemsFor = (role) => {
  if (role === 'provider') {
    return [
      { label: 'Overview', icon: LayoutGrid, to: '/partner' },
      { label: 'My packages', icon: Package },
      { label: 'Add package', icon: PlusSquare },
      { label: 'Booking requests', icon: Inbox },
      { label: 'Profile', icon: User, to: '/profile' },
    ];
  }
  if (role === 'admin') {
    return [
      { label: 'Overview', icon: LayoutGrid, to: '/admin' },
      { label: 'Users', icon: Users },
      { label: 'Destinations', icon: MapPin },
      { label: 'Packages', icon: Package },
      { label: 'Bookings', icon: CalendarDays },
      { label: 'Reviews', icon: Star },
      { label: 'Profile', icon: User, to: '/profile' },
    ];
  }
  return [
    { label: 'Overview', icon: LayoutGrid, to: '/traveller' },
    { label: 'My trips', icon: ArrowRight },
    { label: 'Bookings', icon: CalendarDays },
    { label: 'Wishlist', icon: Heart },
    { label: 'Explore', icon: Search },
    { label: 'Profile', icon: User, to: '/profile' },
  ];
};
