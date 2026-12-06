import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { createPackage, getPackage, updatePackage } from '../../api/packages';
import { listDestinations } from '../../api/destinations';
import { getErrorMessage } from '../../api/client';
import Input, { Select, Textarea } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import { ErrorState } from '../../components/ListState';

const lines = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean);

export default function PackageForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  useTitle(editing ? 'Edit package' : 'Add package');
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: { type: 'stay', durationDays: 1, status: 'draft' },
  });

  const destinations = useFetch(() => listDestinations({ limit: 50 }), []);
  const existing = useFetch(() => (editing ? getPackage(id) : Promise.resolve({ data: { data: null } })), [id]);

  useEffect(() => {
    const pkg = existing.data?.package;
    if (!pkg) return;
    reset({
      title: pkg.title,
      type: pkg.type,
      destination: pkg.destination._id,
      price: pkg.price,
      capacity: pkg.capacity,
      durationDays: pkg.durationDays,
      description: pkg.description,
      inclusions: pkg.inclusions.join('\n'),
      imageUrls: pkg.imageUrls.join('\n'),
    });
  }, [existing.data, reset]);

  const onSubmit = async (values) => {
    setSaving(true);
    const body = {
      title: values.title,
      type: values.type,
      destination: values.destination,
      price: Number(values.price),
      capacity: Number(values.capacity),
      durationDays: Number(values.durationDays) || 1,
      description: values.description,
      inclusions: lines(values.inclusions || ''),
      imageUrls: lines(values.imageUrls || ''),
    };
    try {
      if (editing) {
        await updatePackage(id, body);
        toast.success('Package updated');
      } else {
        await createPackage({ ...body, status: values.status });
        toast.success('Package created');
      }
      navigate('/partner/packages');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (destinations.loading || existing.loading) return <Spinner />;
  if (destinations.error || existing.error) {
    return <ErrorState message={destinations.error || existing.error} onRetry={() => { destinations.reload(); existing.reload(); }} />;
  }

  return (
    <div className="max-w-[760px]">
      <Link to="/partner/packages" className="tap text-[13px] text-mut">← Back to my packages</Link>
      <h1 className="serif text-[34px] leading-[1.15] mt-3.5 mb-8">{editing ? 'Edit package' : 'Add a package'}</h1>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="card p-6 grid gap-4">
        <Input label="Title" error={errors.title?.message} {...register('title', { required: 'Title is required', minLength: { value: 3, message: 'Title must be at least 3 characters' } })} />
        <div className="grid gap-4 min-[560px]:grid-cols-2">
          <Select label="Type" {...register('type')}>
            <option value="stay">Stay (per night)</option>
            <option value="tour">Tour (per person)</option>
            <option value="activity">Activity (per person)</option>
          </Select>
          <Select label="Destination" error={errors.destination?.message} {...register('destination', { required: 'Pick a destination' })}>
            <option value="">Select a destination</option>
            {(destinations.data?.destinations || []).map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
          </Select>
        </div>
        <div className="grid gap-4 min-[560px]:grid-cols-3">
          <Input label="Price in rupees" type="number" min="1" error={errors.price?.message} {...register('price', { required: 'Price is required', min: { value: 1, message: 'Price must be at least 1' } })} />
          <Input label="Capacity (guests)" type="number" min="1" error={errors.capacity?.message} {...register('capacity', { required: 'Capacity is required', min: { value: 1, message: 'At least 1 guest' } })} />
          <Input label="Duration in days" type="number" min="1" {...register('durationDays')} />
        </div>
        <Textarea label="Description" error={errors.description?.message} {...register('description', { required: 'Description is required', minLength: { value: 20, message: 'Description must be at least 20 characters' } })} />
        <Textarea label="Inclusions (one per line)" rows={4} {...register('inclusions')} />
        <Textarea label="Image URLs (one per line)" rows={3} error={errors.imageUrls?.message} {...register('imageUrls', { required: 'Add at least one image URL' })} />
        {!editing && (
          <Select label="Save as" {...register('status')}>
            <option value="draft">Draft (not visible to travellers)</option>
            <option value="published">Published</option>
          </Select>
        )}
        <div className="flex gap-3">
          <Button type="submit" loading={saving}>{editing ? 'Save changes' : 'Create package'}</Button>
          <Link to="/partner/packages"><Button type="button" variant="outline">Cancel</Button></Link>
        </div>
      </form>
    </div>
  );
}
