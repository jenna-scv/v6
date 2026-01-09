import React from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell, Legend
} from 'recharts';
import { AppData } from '../types';

interface ChartsViewProps {
  data: AppData;
  id?: string; // ID for html2canvas targeting
}

// Brindle Palette for Charts - Optimized for Contrast
const COLORS = ['#424143', '#5f6b7c', '#89a6aa', '#1f313b', '#e57a3a']; 

export const ChartsView: React.FC<ChartsViewProps> = ({ data, id }) => {
  return (
    <div id={id || "charts-container"} className="bg-white p-8 space-y-12">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Review Volume */}
        <div className="h-72">
          <h3 className="text-lg font-bold text-brindle-dark mb-4 text-center">Review Volume by Quarter</h3>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.metrics.quarterlyTrend}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
              <XAxis dataKey="label" stroke="#424143" tick={{fill: '#424143'}} />
              <YAxis allowDecimals={false} stroke="#424143" tick={{fill: '#424143'}} />
              <Tooltip 
                cursor={{fill: '#f3f4f6'}} 
                contentStyle={{ borderColor: '#e57a3a', backgroundColor: '#fff', color: '#1f313b' }} 
              />
              <Bar dataKey="reviewCount" fill="#1f313b" radius={[4, 4, 0, 0]} name="Reviews" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Rating Trend */}
        <div className="h-72">
          <h3 className="text-lg font-bold text-brindle-dark mb-4 text-center">Average Rating Trend</h3>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.metrics.quarterlyTrend}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
              <XAxis dataKey="label" stroke="#424143" tick={{fill: '#424143'}} />
              <YAxis domain={[1, 5]} padding={{ top: 20, bottom: 20 }} stroke="#424143" tick={{fill: '#424143'}} />
              <Tooltip contentStyle={{ borderColor: '#e57a3a', backgroundColor: '#fff', color: '#1f313b' }} />
              <Line type="monotone" dataKey="averageRating" stroke="#e57a3a" strokeWidth={3} dot={{r: 6, fill: '#1f313b'}} name="Avg Rating" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
        {/* Rating Distribution - Increased height to prevent cutoff of legend */}
        <div className="h-80">
           <h3 className="text-lg font-bold text-brindle-dark mb-4 text-center">YTD Star Rating Distribution</h3>
           <ResponsiveContainer width="100%" height="100%">
             <PieChart>
               <Pie
                 data={data.metrics.distribution}
                 cx="50%"
                 cy="45%"
                 innerRadius={60}
                 outerRadius={80}
                 paddingAngle={5}
                 dataKey="value"
               >
                 {data.metrics.distribution.map((entry, index) => (
                   <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} strokeWidth={0} />
                 ))}
               </Pie>
               <Tooltip contentStyle={{ borderColor: '#e57a3a', backgroundColor: '#fff', color: '#1f313b' }} />
               <Legend verticalAlign="bottom" height={48} iconType="circle" wrapperStyle={{ paddingTop: '20px' }} />
             </PieChart>
           </ResponsiveContainer>
        </div>

        {/* Textual Stats */}
        <div className="flex flex-col justify-center items-center space-y-6 bg-brindle-light rounded-lg p-6 border border-brindle-muted/20 h-80">
             <div className="text-center">
                 <p className="text-xs text-brindle-text uppercase tracking-widest font-semibold">YTD Average</p>
                 <p className="text-5xl font-bold text-brindle-dark mt-2">{data.metrics.ytdAvg.toFixed(2)}</p>
             </div>
             <div className="w-16 h-1 bg-brindle-orange rounded"></div>
             <div className="text-center">
                 <p className="text-xs text-brindle-text uppercase tracking-widest font-semibold">Total Reviews</p>
                 <p className="text-4xl font-bold text-brindle-text mt-2">{data.metrics.ytdTotal}</p>
             </div>
        </div>
      </div>
    </div>
  );
};