import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { createDestination, getDestination, updateDestination } from '../../api/destinations';
import { getErrorMessage } from '../../api/client';
import Input, { Select, Textarea } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import { ErrorState } from '../../components/ListState';
import { categoryLabel } from '../../utils/format';

const lines = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean);

export default function DestinationForm() {
  const { slug } = useParams();
  const editing = Boolean(slug);
  useTitle(editing ? 'Edit destination' : 'Add destination');
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: { country: 'India', category: 'beach', isActive: true },
  });
  const existing = useFetch(() => (editing ? getDestination(slug) : Promise.resolve({ data: { data: null } })), [slug]);

  useEffect(() => {
    const d = existing.data?.destination;
    if (!d) return;
    reset({
      name: d.name,
      state: d.state,
      country: d.country,
      category: d.category,
      bestTimeToVisit: d.bestTimeToVisit,
      description: d.description,
      imageUrls: d.imageUrls.join('\n'),
      isActive: d.isActive,
    });
  }, [existing.data, reset]);

  const onSubmit = async (values) => {
    setSaving(true);
    const body = {
      name: values.name,
      state: values.state,
      country: values.country,
      category: values.category,
      bestTimeToVisit: values.bestTimeToVisit,
      description: values.description,
      imageUrls: lines(values.imageUrls || ''),
      isActive: Boolean(values.isActive),
    };
    if (values.lat !== '' && values.lng !== '' && values.lat != null && values.lng != null) {
      body.location = { lat: Number(values.lat), lng: Number(values.lng) };
    }
    try {
      if (editing) {
        await updateDestination(existing.data.destination._id, body);
        toast.success('Destination updated');
      } else {
        await createDestination(body);
        toast.success('Destination created');
      }
      navigate('/admin/destinations');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (existing.loading) return <Spinner />;
  if (existing.error) return <ErrorState message={existing.error} onRetry={existing.reload} />;

  return (
    <div className="max-w-[760px]">
      <Link to="/admin/destinations" className="tap text-[13px] text-mut">← Back to destinations</Link>
      <h1 className="serif text-[34px] leading-[1.15] mt-3.5 mb-8">{editing ? 'Edit destination' : 'Add a destination'}</h1>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="card p-6 grid gap-4">
        <div className="grid gap-4 min-[560px]:grid-cols-2">
          <Input label="Name" error={errors.name?.message} {...register('name', { required: 'Name is required', minLength: { value: 2, message: 'Name must be at least 2 characters' } })} />
          <Select label="Category" {...register('category')}>
            {Object.entries(categoryLabel).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Select>
        </div>
        <div className="grid gap-4 min-[560px]:grid-cols-2">
          <Input label="State" error={errors.state?.message} {...register('state', { required: 'State is required' })} />
          <Input label="Country" {...register('country')} />
        </div>
        <Input label="Best time to visit" error={errors.bestTimeToVisit?.message} {...register('bestTimeToVisit', { required: 'Best time to visit is required' })} />
        <Textarea label="Description" error={errors.description?.message} {...register('description', { required: 'Description is required', minLength: { value: 20, message: 'Description must be at least 20 characters' } })} />
        <div className="grid gap-4 min-[560px]:grid-cols-2">
          <Input label="Latitude" type="number" step="any" placeholder="15.4989" {...register('lat')} />
          <Input label="Longitude" type="number" step="any" placeholder="73.8278" {...register('lng')} />
        </div>
        <Textarea label="Image URLs (one per line)" rows={3} {...register('imageUrls')} />
        {editing && (
          <label className="flex items-center gap-2.5 text-sm min-h-10">
            <input type="checkbox" className="accent-ink" {...register('isActive')} />
            Visible to travellers
          </label>
        )}
        <div className="flex gap-3">
          <Button type="submit" loading={saving}>{editing ? 'Save changes' : 'Create destination'}</Button>
          <Link to="/admin/destinations"><Button type="button" variant="outline">Cancel</Button></Link>
        </div>
      </form>
    </div>
  );
}
