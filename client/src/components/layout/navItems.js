import { LayoutGrid, ArrowRight, CalendarDays, Heart, Search, User, Package, PlusSquare, Inbox, Users, MapPin, Star } from 'lucide-react';

export const navItemsFor = (role) => {
  if (role === 'provider') {
    return [
      { label: 'Overview', icon: LayoutGrid, to: '/partner' },
      { label: 'My packages', icon: Package, to: '/partner/packages', exclude: '/partner/packages/new' },
      { label: 'Add package', icon: PlusSquare, to: '/partner/packages/new' },
      { label: 'Booking requests', icon: Inbox, to: '/partner/bookings' },
      { label: 'Profile', icon: User, to: '/profile' },
    ];
  }
  if (role === 'admin') {
    return [
      { label: 'Overview', icon: LayoutGrid, to: '/admin' },
      { label: 'Users', icon: Users, to: '/admin/users' },
      { label: 'Destinations', icon: MapPin, to: '/admin/destinations' },
      { label: 'Packages', icon: Package, to: '/admin/packages' },
      { label: 'Bookings', icon: CalendarDays, to: '/admin/bookings' },
      { label: 'Reviews', icon: Star, to: '/admin/reviews' },
      { label: 'Profile', icon: User, to: '/profile' },
    ];
  }
  return [
    { label: 'Overview', icon: LayoutGrid, to: '/traveller' },
    { label: 'My trips', icon: ArrowRight, to: '/traveller/trips' },
    { label: 'Bookings', icon: CalendarDays, to: '/traveller/bookings' },
    { label: 'Wishlist', icon: Heart, to: '/traveller/wishlist' },
    { label: 'Explore', icon: Search, to: '/packages' },
    { label: 'Profile', icon: User, to: '/profile' },
  ];
};
