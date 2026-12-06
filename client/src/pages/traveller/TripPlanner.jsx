import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import useTitle from '../../hooks/useTitle';
import { getTrip, addItem, updateItem, deleteItem, moveItem } from '../../api/trips';
import { getErrorMessage } from '../../api/client';
import Input, { Select } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';
import { ErrorState } from '../../components/ListState';
import { formatPrice, formatRange, longDate, shortDate } from '../../utils/format';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function ItemForm({ trip, dayNumber, item, onDone, onCancel, onDelete }) {
  const editing = Boolean(item);
  const [saving, setSaving] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    defaultValues: { time: '', title: '', location: '', notes: '', dayNumber },
  });

  useEffect(() => {
    reset({
      time: item?.time || '',
      title: item?.title || '',
      location: item?.location || '',
      notes: item?.notes || '',
      dayNumber: item?.dayNumber || dayNumber,
    });
  }, [item, dayNumber, reset]);

  const onSubmit = async (values) => {
    setSaving(true);
    const body = {
      dayNumber: Number(values.dayNumber),
      title: values.title,
      time: values.time || '',
      location: values.location || '',
      notes: values.notes || '',
    };
    try {
      if (editing) {
        await updateItem(trip._id, item._id, body);
        toast.success('Item updated');
      } else {
        await addItem(trip._id, body);
        toast.success('Item added');
        reset({ time: '', title: '', location: '', notes: '', dayNumber });
      }
      onDone(body.dayNumber);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 p-5 bg-sand rounded-lg grid gap-3">
      <div className="grid gap-3 min-[700px]:grid-cols-[110px_1fr_1fr_auto] items-end">
        <Input label="Time" placeholder="10:00" error={errors.time?.message} {...register('time', { validate: (v) => !v || TIME.test(v) || 'Use 24h time like 09:30' })} />
        <Input label="Activity" placeholder="Dudhsagar falls trip" error={errors.title?.message} {...register('title', { required: 'Activity is required', minLength: { value: 2, message: 'Too short' } })} />
        <Input label="Location" placeholder="Place" {...register('location')} />
        <Button type="submit" variant="dark" loading={saving}>{editing ? 'Save' : 'Add'}</Button>
      </div>
      {editing && (
        <div className="grid gap-3 min-[700px]:grid-cols-[110px_1fr_auto_auto] items-end">
          <Select label="Day" {...register('dayNumber')}>
            {Array.from({ length: trip.dayCount }, (_, i) => <option key={i} value={i + 1}>Day {i + 1}</option>)}
          </Select>
          <Input label="Notes (optional)" {...register('notes')} />
          <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
          <Button type="button" variant="outline" onClick={onDelete}>Remove</Button>
        </div>
      )}
      {!editing && <Input label="Notes (optional)" {...register('notes')} />}
    </form>
  );
}

export default function TripPlanner() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(() => getTrip(id), [id]);
  const trip = data?.trip;
  useTitle(trip ? trip.title : 'Trip planner');

  const [day, setDay] = useState(1);
  const [editing, setEditing] = useState(null);
  const [toRemove, setToRemove] = useState(null);
  const [busy, setBusy] = useState(false);

  if (loading && !trip) return <Spinner />;
  if (error && !trip) return <ErrorState message={error} onRetry={reload} />;

  const current = trip.days[Math.min(day, trip.dayCount) - 1];
  const estimate = trip.estimate;

  const move = async (item, direction) => {
    setBusy(true);
    try {
      await moveItem(trip._id, item._id, direction);
      await reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await deleteItem(trip._id, toRemove._id);
      toast.success('Item removed');
      setEditing(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setToRemove(null);
      setBusy(false);
    }
  };

  const saved = (dayNumber) => {
    setEditing(null);
    setDay(dayNumber);
    reload();
  };

  return (
    <div>
      <div className="relative h-[220px] rounded-lg overflow-hidden text-white">
        <div className="ph absolute inset-0"><img src={trip.destination.imageUrls?.[0]} alt="" /></div>
        <div className="absolute inset-0 bg-gradient-to-r from-black/60 to-black/5" />
        <div className="absolute left-5 min-[700px]:left-9 bottom-[30px] right-5">
          <p className="eyebrow text-white/85">
            {trip.destination.name} · {formatRange(trip.startDate, trip.endDate)} · {trip.travellersCount} {trip.travellersCount === 1 ? 'traveller' : 'travellers'}
          </p>
          <h1 className="serif text-[clamp(28px,4vw,40px)] leading-[1.08] mt-1.5">{trip.title}</h1>
        </div>
        <Link to={`/traveller/trips/${trip._id}/edit`} className="absolute right-4 top-4 min-[700px]:right-6 min-[700px]:top-auto min-[700px]:bottom-7">
          <Button variant="light" small>Edit trip</Button>
        </Link>
      </div>

      <div className="flex flex-wrap gap-9 mt-8">
        <div className="flex-[1_1_560px] min-w-0">
          <div className="flex flex-wrap gap-2 mb-7">
            {trip.days.map((d) => (
              <Chip key={d.dayNumber} active={d.dayNumber === current.dayNumber} onClick={() => { setDay(d.dayNumber); setEditing(null); }}>
                Day {d.dayNumber} · {shortDate(d.date)}
              </Chip>
            ))}
          </div>
          <h2 className="serif text-2xl mb-5">Day {current.dayNumber} · {longDate(current.date)}</h2>

          {current.items.length === 0 ? (
            <div className="card p-8 text-center text-mut">Nothing planned for this day yet. Add the first activity below.</div>
          ) : (
            <div className="relative pl-8">
              <div className="absolute left-[7px] top-2.5 bottom-2.5 w-px bg-line" />
              {current.items.map((item, i) => (
                <div key={item._id} className="card flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-[18px] mb-3.5 relative">
                  <span className="absolute -left-[31px] top-6 w-[15px] h-[15px] rounded-full bg-white border-2 border-pine" />
                  <div className="w-16 serif"><b className="text-xl">{item.time || '–'}</b></div>
                  <div className="flex-1 min-w-[160px]">
                    <b>{item.title}</b>
                    {(item.location || item.notes) && <p className="text-[13px] text-mut">{[item.location, item.notes].filter(Boolean).join(' · ')}</p>}
                  </div>
                  <div className="flex gap-1.5">
                    <Button variant="outline" small aria-label="Move up" className="w-9 max-[900px]:w-10 !px-0" disabled={busy || i === 0} onClick={() => move(item, 'up')}>↑</Button>
                    <Button variant="outline" small aria-label="Move down" className="w-9 max-[900px]:w-10 !px-0" disabled={busy || i === current.items.length - 1} onClick={() => move(item, 'down')}>↓</Button>
                    <Button variant="outline" small onClick={() => setEditing(item)}>Edit</Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <ItemForm
            trip={trip}
            dayNumber={current.dayNumber}
            item={editing}
            onDone={saved}
            onCancel={() => setEditing(null)}
            onDelete={() => setToRemove(editing)}
          />
        </div>

        <aside className="flex-[0_1_320px] grid gap-[18px] content-start w-full">
          <div className="card p-6">
            <p className="eyebrow">Trip cost estimate</p>
            <p className="serif text-[40px] font-semibold mt-1.5 mb-3.5">{formatPrice(estimate.total)}</p>
            <div className="grid gap-2 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-mut">Stay{estimate.stayPerNight ? ` (${formatPrice(estimate.stayPerNight)} × ${estimate.nights} ${estimate.nights === 1 ? 'night' : 'nights'})` : ''}</span>
                <span>{estimate.stayPerNight ? formatPrice(estimate.stayTotal) : '–'}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-mut">Activities{estimate.activityPerPerson ? ` (${formatPrice(estimate.activityPerPerson)} × ${trip.travellersCount})` : ''}</span>
                <span>{estimate.activityPerPerson ? formatPrice(estimate.activityTotal) : '–'}</span>
              </div>
            </div>
            <p className="text-[13px] text-mut mt-4">Based on the lowest priced stay and activity in {trip.destination.name}.</p>
          </div>
          <div className="card p-6">
            <p className="eyebrow mb-3.5">Stays and experiences</p>
            <p className="text-sm text-mut">Book a stay or an activity in {trip.destination.name} to go with this plan.</p>
            <Link to={`/packages?destination=${trip.destination.slug}`} className="block mt-[18px]">
              <Button variant="outline" small className="w-full">Find activities in {trip.destination.name}</Button>
            </Link>
          </div>
        </aside>
      </div>

      <Modal
        open={Boolean(toRemove)}
        title="Remove this item?"
        message={toRemove ? `${toRemove.title} will be taken out of the plan.` : ''}
        confirmText="Remove"
        loading={busy}
        onConfirm={remove}
        onClose={() => setToRemove(null)}
      />
    </div>
  );
}
