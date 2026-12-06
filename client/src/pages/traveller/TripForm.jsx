import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { createTrip, getTrip, updateTrip } from '../../api/trips';
import { listDestinations } from '../../api/destinations';
import { getErrorMessage } from '../../api/client';
import Input, { Select, Textarea } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import { ErrorState } from '../../components/ListState';

export default function TripForm() {
  const { id } = useParams();
  const editing = Boolean(id);
  useTitle(editing ? 'Edit trip' : 'Plan a new trip');
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, reset, getValues, formState: { errors } } = useForm({ defaultValues: { travellersCount: 1 } });

  const destinations = useFetch(() => listDestinations({ limit: 50 }), []);
  const existing = useFetch(() => (editing ? getTrip(id) : Promise.resolve({ data: { data: null } })), [id]);

  useEffect(() => {
    const trip = existing.data?.trip;
    if (!trip) return;
    reset({
      title: trip.title,
      destination: trip.destination._id,
      startDate: trip.startDate.slice(0, 10),
      endDate: trip.endDate.slice(0, 10),
      travellersCount: trip.travellersCount,
      notes: trip.notes || '',
    });
  }, [existing.data, reset]);

  const onSubmit = async (values) => {
    setSaving(true);
    const body = {
      title: values.title,
      destination: values.destination,
      startDate: values.startDate,
      endDate: values.endDate,
      travellersCount: Number(values.travellersCount) || 1,
      notes: values.notes || undefined,
    };
    try {
      if (editing) {
        await updateTrip(id, body);
        toast.success('Trip updated');
        navigate(`/traveller/trips/${id}`);
      } else {
        const res = await createTrip(body);
        toast.success('Trip created');
        navigate(`/traveller/trips/${res.data.data.trip._id}`);
      }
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

  const backTo = editing ? `/traveller/trips/${id}` : '/traveller/trips';

  return (
    <div className="max-w-[680px]">
      <Link to={backTo} className="tap text-[13px] text-mut">← Back</Link>
      <h1 className="serif text-[34px] leading-[1.15] mt-3.5 mb-8">{editing ? 'Edit trip' : 'Plan a new trip'}</h1>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="card p-6 grid gap-4">
        <Input label="Trip name" placeholder="Goa Beach Escape" error={errors.title?.message} {...register('title', { required: 'Trip name is required', minLength: { value: 3, message: 'Trip name must be at least 3 characters' } })} />
        <Select label="Destination" error={errors.destination?.message} {...register('destination', { required: 'Pick a destination' })}>
          <option value="">Select a destination</option>
          {(destinations.data?.destinations || []).map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
        </Select>
        <div className="grid gap-4 min-[560px]:grid-cols-3">
          <Input label="Start date" type="date" error={errors.startDate?.message} {...register('startDate', { required: 'Start date is required' })} />
          <Input
            label="End date"
            type="date"
            error={errors.endDate?.message}
            {...register('endDate', {
              required: 'End date is required',
              validate: (value) => !getValues('startDate') || value > getValues('startDate') || 'End date must be after start date',
            })}
          />
          <Input label="Travellers" type="number" min="1" error={errors.travellersCount?.message} {...register('travellersCount', { required: 'Add at least 1 traveller', min: { value: 1, message: 'At least 1 traveller' } })} />
        </div>
        <Textarea label="Notes (optional)" rows={3} {...register('notes')} />
        <div className="flex gap-3">
          <Button type="submit" loading={saving}>{editing ? 'Save changes' : 'Create trip'}</Button>
          <Link to={backTo}><Button type="button" variant="outline">Cancel</Button></Link>
        </div>
      </form>
    </div>
  );
}
