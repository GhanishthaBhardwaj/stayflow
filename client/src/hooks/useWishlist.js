import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { addToWishlist, listWishlist, removeFromWishlist } from '../api/wishlist';
import { getErrorMessage } from '../api/client';

export default function useWishlist() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [entries, setEntries] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const isTraveller = user?.role === 'traveller';

  useEffect(() => {
    if (!isTraveller) {
      setEntries([]);
      setLoaded(true);
      return;
    }
    listWishlist()
      .then((res) => setEntries(res.data.data.wishlist))
      .catch(() => setEntries([]))
      .finally(() => setLoaded(true));
  }, [isTraveller]);

  const findEntry = (type, id) => entries.find((e) => e.itemType === type && e.item?._id === id);

  const toggle = useCallback(
    async (type, item) => {
      if (!user) {
        toast('Log in to save places');
        navigate('/login');
        return;
      }
      const entry = findEntry(type, item._id);
      try {
        if (entry) {
          await removeFromWishlist(entry._id);
          setEntries((list) => list.filter((e) => e._id !== entry._id));
          toast.success('Removed from wishlist');
        } else {
          const res = await addToWishlist(type, item._id);
          setEntries((list) => [{ ...res.data.data.entry, item }, ...list]);
          toast.success('Saved to wishlist');
        }
      } catch (err) {
        toast.error(getErrorMessage(err));
      }
    },
    [user, entries]
  );

  const heartProps = (type, item) => {
    if (user && !isTraveller) return {};
    return { saved: Boolean(findEntry(type, item._id)), onSave: () => toggle(type, item) };
  };

  return { entries, loaded, heartProps, toggle };
}
