import { useForm as useRHForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API_BASE } from '../config';
import { Sparkles, MapPin, Calendar, DollarSign, Activity, Navigation2 } from 'lucide-react';

const NewTrip = () => {
  const { register, handleSubmit, formState: { errors } } = useRHForm();
  const navigate = useNavigate();

  const onSubmit = async (data: any) => {
    const token = localStorage.getItem('token');
    try {
      const formattedData = {
        ...data,
        interests: data.interests.split(',').map((i: string) => i.trim())
      };
      const response = await axios.post(`${API_BASE}/trips/`, formattedData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      navigate(`/itinerary/${response.data.id}`);
    } catch (error) {
      console.error(error);
      alert('Failed to create trip.');
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 pt-24 pb-12">
      <div className="container mx-auto px-6 md:px-12 max-w-3xl">
        <div className="mb-10 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-white shadow-sm border border-zinc-100 mb-6 text-accent">
            <Sparkles className="w-8 h-8" />
          </div>
          <h1 className="text-4xl font-bold text-zinc-900 mb-4">Design Your Dream Trip</h1>
          <p className="text-lg text-zinc-600">Tell us what you're looking for, and our AI will craft the perfect itinerary.</p>
        </div>

        <div className="glass rounded-3xl p-8 md:p-12 shadow-xl">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
            {/* Starting From + Destination */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2 flex items-center gap-2">
                  <Navigation2 className="w-4 h-4 text-accent" /> Starting From
                </label>
                <input
                  {...register("starting_from")}
                  className="w-full p-4 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-accent outline-none"
                  placeholder="e.g. New Delhi, Mumbai"
                />
                <p className="text-xs text-zinc-400 mt-1.5">Your departure city (used to plan your full journey)</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-accent" /> Destination
                </label>
                <input
                  {...register("destination", { required: true })}
                  className="w-full p-4 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-accent outline-none"
                  placeholder="e.g. Kyoto"
                />
                {errors.destination && <p className="text-xs text-red-500 mt-1.5">Destination is required</p>}
              </div>
            </div>

            {/* Country */}
            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-2">Country (Optional)</label>
              <input
                {...register("country")}
                className="w-full p-4 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-accent outline-none"
                placeholder="e.g. Japan"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2 flex items-center gap-2"><Calendar className="w-4 h-4 text-accent"/> Start Date</label>
                <input type="date" {...register("start_date", { required: true })} className="w-full p-4 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-accent outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2">End Date</label>
                <input type="date" {...register("end_date", { required: true })} className="w-full p-4 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-accent outline-none" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2 flex items-center gap-2"><DollarSign className="w-4 h-4 text-accent"/> Budget</label>
                <select {...register("budget", { required: true })} className="w-full p-4 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-accent outline-none">
                  <option value="Budget-friendly">Budget-friendly</option>
                  <option value="Moderate">Moderate</option>
                  <option value="Luxury">Luxury</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-2 flex items-center gap-2"><Activity className="w-4 h-4 text-accent"/> Travel Style</label>
                <select {...register("travel_style", { required: true })} className="w-full p-4 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-accent outline-none">
                  <option value="Relaxing">Relaxing</option>
                  <option value="Adventure">Adventure</option>
                  <option value="Cultural">Cultural</option>
                  <option value="Nightlife & Party">Nightlife & Party</option>
                  <option value="Family Friendly">Family Friendly</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700 mb-2">Interests (comma separated)</label>
              <textarea {...register("interests")} rows={3} className="w-full p-4 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-accent outline-none resize-none" placeholder="e.g. Photography, Local Street Food, Museums"></textarea>
            </div>

            <button type="submit" className="btn-primary w-full py-5 text-xl mt-4 shadow-lg shadow-accent/20">
              Generate My Itinerary
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default NewTrip;
