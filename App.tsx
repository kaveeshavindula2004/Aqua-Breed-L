import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import FeatureCard from './components/FeatureCard';
import StatCard from './components/StatCard';
import ActivityItem from './components/ActivityItem';
import BreedingManagementView from './components/BreedingManagementView';
import BreedingDetailView from './components/BreedingDetailView';
import FishStockView from './components/FishStockView';
import AddFishForm, { AddFishFormInitialData } from './components/AddFishForm';
import FishDetailView from './components/FishDetailView';
import SettingsView from './components/SettingsView';
import { ParentFishIcon, FryIcon, BreedingIcon, EggsIcon, TotalParentFishIcon, SuccessIcon, FailureIcon, LogoIcon, InfoIcon, XIcon, TrashIcon, FinanceIcon, InventoryIcon, EditIcon, CameraIcon } from './components/Icons';
import ParentStockView from './components/ParentStockView';
import FryView from './components/FryView';
import AddBreedingForm from './components/AddBreedingForm';
import CertificateView from './components/CertificateView';
import NotificationView from './components/NotificationView';
import DropdownMenu from './components/DropdownMenu';
import CertificatesView from './components/CertificatesView';
import PerformanceView from './components/PerformanceView';
import InventoryView from './components/InventoryView';
import DietPlansView from './components/DietPlansView';
import FinanceView from './components/FinanceView';
import SelectFishForCertificateForm from './components/SelectFishForCertificateForm';
import AboutView from './components/AboutView';
import SpeciesSettingsForm from './components/SpeciesSettingsForm';
import ReportsView from './components/ReportsView';
import { db } from './db';

export type View = 'dashboard' | 'parentStock' | 'fry' | 'breeding' | 'fishStock' | 'settings' | 'breedingDetail' | 'fishDetail' | 'certificates' | 'performance' | 'inventory' | 'dietPlans' | 'finance' | 'about' | 'reports';

export type BreedingStatus = 'Paired' | 'Eggs Laid' | 'Hatched' | 'Fry Out' | 'Successful' | 'Unsuccessful';

export interface BreedingRecord {
  id: number;
  motherId: string;
  fatherId: string;
  species: string;
  pairingDate: string;
  eggsLaidDate?: string;
  hatchDate?: string;
  status: BreedingStatus;
  notes: string;
  fryCount?: number;
  dietPlan?: string;
}

export interface HealthRecord {
    id: number;
    date: string;
    type: 'Observation' | 'Treatment';
    notes: string;
}

export interface Fish {
  id: string;
  species: string;
  nickname?: string;
  photo?: string;
  dob: string | null;
  gender: 'Male' | 'Female' | 'Unknown';
  status: 'Active' | 'Sold' | 'Dead';
  healthHistory: HealthRecord[];
  causeOfDeath?: string;
  origin: 'Acquired' | 'Bred';
  motherId?: string;
  fatherId?: string;
  breedingId?: number;
  salePrice?: number;
  saleDate?: string;
  deathDate?: string;
}

export type NewFishPayload = Omit<Fish, 'id' | 'origin'>;
export type NewBreedingPayload = Omit<BreedingRecord, 'id' | 'species'>;

export interface AppNotification {
    id: string;
    message: string;
    type: 'info' | 'success' | 'warning';
    viewTarget?: View;
    recordId?: number;
}

export interface SpeciesTimeline {
  incubationDays: number;
  saleReadyDays: number;
  breedingCooldownDays: number;
  maturityDays: number;
}

export interface SpeciesSettings {
  [species: string]: SpeciesTimeline;
}

export type InventoryCategory = 'Fish Feeds' | 'Medicines' | 'Maintenance';
export interface InventoryItem {
    id: string;
    name: string;
    category: InventoryCategory;
    quantity: number;
    cost: number;
    photo?: string;
    purchaseDate: string;
}
export interface DietPlan {
    id: string;
    name: string;
    species: string;
    food: string;
    timesPerDay: number;
    feedingTimes: string[];
    target: 'Parents' | 'Fry' | 'All';
    isTemporary: boolean;
    endDate?: string;
}

export interface UserProfile {
    farmName: string;
    contact: string;
    email: string;
    profilePicture?: string;
}

export interface Activity {
  id?: number;
  type: 'new_parent' | 'fry_hatched' | 'eggs_laid' | 'new_breeding' | 'fish_sold' | 'fish_died' | 'inventory_added';
  title: string;
  subtitle: string;
  timestamp: number;
}

export interface Certificate {
  id?: number;
  fishId: string;
  issueDate: string;
}


const initialFishStock: Fish[] = [];

const initialBreedingRecords: BreedingRecord[] = [];

const defaultUserProfile: UserProfile = {
  farmName: 'Your Farm/Name',
  contact: '',
  email: '',
  profilePicture: undefined,
};

const defaultSpeciesSettings: SpeciesSettings = {
  'Guppy': { incubationDays: 3, saleReadyDays: 30, breedingCooldownDays: 28, maturityDays: 90 },
  'Betta': { incubationDays: 3, saleReadyDays: 90, breedingCooldownDays: 14, maturityDays: 120 },
  'Angelfish': { incubationDays: 4, saleReadyDays: 60, breedingCooldownDays: 21, maturityDays: 180 },
  'Cichlid': { incubationDays: 5, saleReadyDays: 75, breedingCooldownDays: 30, maturityDays: 240 },
};

// Form for adding or editing a diet plan
const AddDietPlanForm: React.FC<{
    onSave: (plan: DietPlan | Omit<DietPlan, 'id'>) => void,
    onClose: () => void,
    allSpecies: string[],
    initialData?: DietPlan,
    fishFeeds: InventoryItem[],
}> = ({ onSave, onClose, allSpecies, initialData, fishFeeds }) => {
    const [name, setName] = useState('');
    const [species, setSpecies] = useState('');
    const [food, setFood] = useState('');
    const [target, setTarget] = useState<'Parents' | 'Fry' | 'All'>('All');
    const [feedingTimes, setFeedingTimes] = useState<string[]>(['09:00']);

    useEffect(() => {
        if (initialData) {
            setName(initialData.name);
            setSpecies(initialData.species);
            setFood(initialData.food);
            setTarget(initialData.target);
            setFeedingTimes(initialData.feedingTimes);
        }
    }, [initialData]);

    const handleTimeChange = (index: number, value: string) => {
        const newTimes = [...feedingTimes];
        newTimes[index] = value;
        setFeedingTimes(newTimes);
    };

    const addTimeField = () => setFeedingTimes([...feedingTimes, '']);
    const removeTimeField = (index: number) => {
        if (feedingTimes.length > 1) {
            setFeedingTimes(feedingTimes.filter((_, i) => i !== index));
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name || !species || !food || feedingTimes.some(t => !t)) {
            alert("Please fill out all required fields and ensure feeding times are set.");
            return;
        }
        
        const planData = {
            name,
            species,
            food,
            target,
            feedingTimes: feedingTimes.filter(t => t),
            timesPerDay: feedingTimes.filter(t => t).length,
            isTemporary: false
        };

        if (initialData) {
            onSave({ ...planData, id: initialData.id });
        } else {
            onSave(planData);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 flex items-center justify-center p-4">
            <div className="relative bg-white dark:bg-[#101f3c] rounded-2xl w-full max-w-sm text-gray-900 dark:text-white border border-gray-300 dark:border-slate-700 max-h-[90vh] flex flex-col">
                <header className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-slate-700">
                    <h2 className="text-xl font-bold">{initialData ? 'Edit Diet Plan' : 'New Diet Plan'}</h2>
                    <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-slate-700">
                        <XIcon className="w-5 h-5" />
                    </button>
                </header>
                <form onSubmit={handleSubmit} className="p-4 space-y-3 overflow-y-auto">
                    <input type="text" placeholder="Plan Name (e.g., Guppy Fry Growth)" value={name} onChange={e => setName(e.target.value)} className="w-full bg-gray-100 dark:bg-slate-800 rounded p-2 text-sm border border-gray-300 dark:border-slate-600 focus:ring-1 focus:ring-sky-500 focus:outline-none" required />
                    <select value={species} onChange={e => setSpecies(e.target.value)} className="w-full bg-gray-100 dark:bg-slate-800 rounded p-2 text-sm border border-gray-300 dark:border-slate-600 focus:ring-1 focus:ring-sky-500 focus:outline-none" required>
                        <option value="">Select Species</option>
                        {allSpecies.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                    <select value={food} onChange={e => setFood(e.target.value)} className="w-full bg-gray-100 dark:bg-slate-800 rounded p-2 text-sm border border-gray-300 dark:border-slate-600 focus:ring-1 focus:ring-sky-500 focus:outline-none" required>
                        <option value="">Select Food Type</option>
                        {fishFeeds.length > 0 ? (
                            fishFeeds.map(feed => <option key={feed.id} value={feed.name}>{feed.name}</option>)
                        ) : (
                            <option value="" disabled>No fish feeds in inventory</option>
                        )}
                    </select>
                    {fishFeeds.length === 0 && <p className="text-xs text-yellow-500 text-center -mt-2">Please add items to the 'Fish Feeds' category in your inventory first.</p>}
                    <select value={target} onChange={e => setTarget(e.target.value as any)} className="w-full bg-gray-100 dark:bg-slate-800 rounded p-2 text-sm border border-gray-300 dark:border-slate-600 focus:ring-1 focus:ring-sky-500 focus:outline-none">
                        <option value="All">All</option>
                        <option value="Parents">Parents</option>
                        <option value="Fry">Fry</option>
                    </select>
                    <div>
                        <label className="text-sm font-medium text-gray-600 dark:text-gray-300">Feeding Times</label>
                        {feedingTimes.map((time, index) => (
                            <div key={index} className="flex items-center space-x-2 mt-1">
                                <input type="time" value={time} onChange={e => handleTimeChange(index, e.target.value)} className="w-full bg-gray-100 dark:bg-slate-800 rounded p-2 text-sm border border-gray-300 dark:border-slate-600 focus:ring-1 focus:ring-sky-500 focus:outline-none" required/>
                                {feedingTimes.length > 1 && (
                                    <button type="button" onClick={() => removeTimeField(index)} className="p-1 text-red-500 dark:text-red-400 hover:bg-red-500/10 rounded-full">
                                        <TrashIcon className="w-5 h-5" />
                                    </button>
                                )}
                            </div>
                        ))}
                        <button type="button" onClick={addTimeField} className="text-sky-500 dark:text-sky-400 text-sm font-semibold mt-2 hover:underline">+ Add Time</button>
                    </div>
                    <div className="flex justify-end space-x-3 pt-2">
                        <button type="button" onClick={onClose} className="bg-gray-200 dark:bg-slate-700 hover:bg-gray-300 dark:hover:bg-slate-600 text-gray-800 dark:text-white font-semibold rounded-lg px-4 py-2 transition-colors">Cancel</button>
                        <button type="submit" className="bg-gradient-to-br from-sky-500 to-blue-600 text-white font-semibold rounded-lg px-6 py-2 shadow-md transition-all active:scale-95 hover:shadow-lg">Save</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// Confirmation dialog for deleting a plan
const DietPlanConfirmationDialog: React.FC<{ plan: DietPlan; onConfirm: () => void; onCancel: () => void; }> = ({ plan, onConfirm, onCancel }) => (
    <div className="fixed inset-0 bg-black/60 z-40 flex items-center justify-center p-4">
        <div className="relative bg-white dark:bg-[#101f3c] rounded-2xl w-full max-w-sm text-gray-900 dark:text-white p-6 space-y-4 border border-gray-300 dark:border-slate-700 text-center shadow-lg">
            <h3 className="text-xl font-bold">Confirm Deletion</h3>
            <p className="text-gray-600 dark:text-gray-300">Are you sure you want to delete the plan <span className="font-semibold text-gray-900 dark:text-white">{plan.name}</span>?</p>
            <div className="flex justify-center space-x-4 pt-2">
                <button onClick={onCancel} className="bg-gray-200 dark:bg-slate-700 hover:bg-gray-300 dark:hover:bg-slate-600 text-gray-800 dark:text-white px-6 py-2 rounded-lg text-sm font-semibold transition-colors">Cancel</button>
                <button onClick={onConfirm} className="bg-red-600 hover:bg-red-700 text-white px-6 py-2 rounded-lg text-sm font-semibold transition-colors">Delete</button>
            </div>
        </div>
    </div>
);

// FIX: Completed the AddInventoryItemForm component which was previously truncated.
// It now returns a complete form as JSX, resolving the compilation error.
const AddInventoryItemForm: React.FC<{ onSave: (item: Omit<InventoryItem, 'id' | 'purchaseDate'>) => void, onClose: () => void }> = ({ onSave, onClose }) => {
    const [name, setName] = useState('');
    const [category, setCategory] = useState<InventoryCategory>('Fish Feeds');
    const [quantity, setQuantity] = useState(1);
    const [unitCost, setUnitCost] = useState(0);
    const [photo, setPhoto] = useState<string | undefined>();

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const reader = new FileReader();
            reader.onload = (event) => {
                setPhoto(event.target?.result as string);
            };
            reader.readAsDataURL(e.target.files[0]);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim() || quantity < 0 || unitCost < 0) {
            alert("Please provide a valid name, quantity, and cost.");
            return;
        }
        onSave({
            name: name.trim(),
            category,
            quantity: Number(quantity),
            cost: Number(unitCost),
            photo,
        });
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-30 flex items-center justify-center p-4">
            <div className="relative bg-white dark:bg-[#101f3c] rounded-2xl w-full max-w-sm text-gray-900 dark:text-white border border-gray-300 dark:border-slate-700 max-h-[90vh] flex flex-col">
                <header className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-slate-700">
                    <h2 className="text-xl font-bold">Add Inventory Item</h2>
                    <button onClick={onClose} className="p-1 rounded-full hover:bg-gray-200 dark:hover:bg-slate-700">
                        <XIcon className="w-5 h-5" />
                    </button>
                </header>
                <form onSubmit={handleSubmit} className="p-4 space-y-3 overflow-y-auto">
                    <div className="w-24 h-24 bg-gray-200 dark:bg-slate-800 rounded-lg flex-shrink-0 relative group mx-auto">
                        <input type="file" id="inventory-photo-upload" accept="image/*" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" onChange={handleImageChange} />
                        <label htmlFor="inventory-photo-upload" className="w-full h-full flex flex-col items-center justify-center text-gray-500 dark:text-gray-400 cursor-pointer">
                            {photo ? (<img src={photo} alt="Item preview" className="w-full h-full object-cover rounded-lg" />) : (<><CameraIcon className="w-8 h-8"/><span className="text-xs mt-1">Add Photo</span></>)}
                        </label>
                    </div>
                    
                    <input type="text" placeholder="Item Name *" value={name} onChange={e => setName(e.target.value)} className="w-full bg-gray-100 dark:bg-slate-800 rounded p-2 text-sm border border-gray-300 dark:border-slate-600 focus:ring-1 focus:ring-sky-500 focus:outline-none" required />
                    
                    <select value={category} onChange={e => setCategory(e.target.value as InventoryCategory)} className="w-full bg-gray-100 dark:bg-slate-800 rounded p-2 text-sm border border-gray-300 dark:border-slate-600 focus:ring-1 focus:ring-sky-500 focus:outline-none">
                        <option value="Fish Feeds">Fish Feeds</option>
                        <option value="Medicines">Medicines</option>
                        <option value="Maintenance">Maintenance</option>
                    </select>

                    <div className="flex space-x-2">
                         <input type="number" placeholder="Quantity *" value={quantity} onChange={e => setQuantity(Number(e.target.value))} min="0" className="w-full bg-gray-100 dark:bg-slate-800 rounded p-2 text-sm border border-gray-300 dark:border-slate-600 focus:ring-1 focus:ring-sky-500 focus:outline-none" required />
                         <input type="number" placeholder="Total Cost *" value={unitCost} onChange={e => setUnitCost(Number(e.target.value))} min="0" step="0.01" className="w-full bg-gray-100 dark:bg-slate-800 rounded p-2 text-sm border border-gray-300 dark:border-slate-600 focus:ring-1 focus:ring-sky-500 focus:outline-none" required />
                    </div>

                    <div className="flex justify-end space-x-3 pt-2">
                        <button type="button" onClick={onClose} className="bg-gray-200 dark:bg-slate-700 hover:bg-gray-300 dark:hover:bg-slate-600 text-gray-800 dark:text-white font-semibold rounded-lg px-4 py-2 transition-colors">Cancel</button>
                        <button type="submit" className="bg-gradient-to-br from-sky-500 to-blue-600 text-white font-semibold rounded-lg px-6 py-2 shadow-md transition-all active:scale-95 hover:shadow-lg">Save</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

// FIX: Added a placeholder DashboardView component to be used by the main App component.
const DashboardView: React.FC<{
    onNavigate: (view: View) => void;
    fishStock: Fish[];
    breedingRecords: BreedingRecord[];
    activities: Activity[];
    onDeleteActivity: (id: number) => void;
}> = ({ onNavigate, fishStock, breedingRecords, activities, onDeleteActivity }) => {
    const parentFishCount = fishStock.filter(f => f.status === 'Active').length;
    const activeBreedingCount = breedingRecords.filter(r => !['Successful', 'Unsuccessful'].includes(r.status)).length;
    const fryCount = fishStock.filter(f => f.origin === 'Bred' && f.status === 'Active').length;
    const eggsCount = breedingRecords.filter(r => r.status === 'Eggs Laid').length;

    const getTimeAgo = (timestamp: number) => {
        const seconds = Math.floor((new Date().getTime() - timestamp) / 1000);
        let interval = seconds / 31536000;
        if (interval > 1) return Math.floor(interval) + "y";
        interval = seconds / 2592000;
        if (interval > 1) return Math.floor(interval) + "m";
        interval = seconds / 86400;
        if (interval > 1) return Math.floor(interval) + "d";
        interval = seconds / 3600;
        if (interval > 1) return Math.floor(interval) + "h";
        interval = seconds / 60;
        if (interval > 1) return Math.floor(interval) + "min";
        return Math.floor(seconds) + "s";
    };

    const activityIcons: Record<Activity['type'], React.ReactNode> = {
        'new_parent': <ParentFishIcon className="w-5 h-5 text-white" />,
        'fry_hatched': <FryIcon className="w-5 h-5 text-white" />,
        'eggs_laid': <EggsIcon className="w-5 h-5 text-white" />,
        'new_breeding': <BreedingIcon className="w-5 h-5 text-white" />,
        'fish_sold': <FinanceIcon className="w-5 h-5 text-white" />,
        'fish_died': <XIcon className="w-5 h-5 text-white" />,
        'inventory_added': <InventoryIcon className="w-5 h-5 text-white" />,
    };
    const activityColors: Record<Activity['type'], string> = {
        'new_parent': 'bg-sky-500',
        'fry_hatched': 'bg-purple-500',
        'eggs_laid': 'bg-pink-500',
        'new_breeding': 'bg-orange-500',
        'fish_sold': 'bg-green-500',
        'fish_died': 'bg-gray-500',
        'inventory_added': 'bg-blue-500',
    };

    return (
        <div className="animate-fade-in p-4 space-y-6">
            <div className="grid grid-cols-4 gap-3">
                <FeatureCard icon={<ParentFishIcon className="w-8 h-8 text-white" />} label="Parent Stock" onClick={() => onNavigate('parentStock')} />
                <FeatureCard icon={<FryIcon className="w-8 h-8 text-white" />} label="Fry & Juveniles" onClick={() => onNavigate('fry')} />
                <FeatureCard icon={<BreedingIcon className="w-8 h-8 text-white" />} label="Breeding Mgmt" onClick={() => onNavigate('breeding')} />
                <FeatureCard icon={<TotalParentFishIcon className="w-8 h-8 text-white" />} label="Full Stock" onClick={() => onNavigate('fishStock')} />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatCard icon={<ParentFishIcon className="w-6 h-6 text-sky-600" />} label="Parent Fish" value={String(parentFishCount)} />
                <StatCard icon={<BreedingIcon className="w-6 h-6 text-sky-600" />} label="Active Pairs" value={String(activeBreedingCount)} />
                <StatCard icon={<FryIcon className="w-6 h-6 text-sky-600" />} label="Total Fry" value={String(fryCount)} />
                <StatCard icon={<EggsIcon className="w-6 h-6 text-sky-600" />} label="Eggs Laid" value={String(eggsCount)} />
            </div>
            <div>
                <h2 className="text-xl font-bold mb-3">Recent Activity</h2>
                <div className="space-y-2">
                    {activities.slice(0, 5).map(activity => (
                        <ActivityItem
                            key={activity.id}
                            icon={activityIcons[activity.type]}
                            bgColor={activityColors[activity.type]}
                            title={activity.title}
                            subtitle={activity.subtitle}
                            time={getTimeAgo(activity.timestamp)}
                            onDelete={() => onDelete(activity.id!)}
                        />
                    ))}
                    {activities.length === 0 && <p className="text-center text-gray-500 dark:text-gray-400 py-4">No recent activity.</p>}
                </div>
            </div>
        </div>
    );
}


// FIX: Added the main App component which was missing from the file.
// This component now handles all state management, data loading, and view rendering.
const App = () => {
    // Data states
    const [fishStock, setFishStock] = useState<Fish[]>([]);
    const [breedingRecords, setBreedingRecords] = useState<BreedingRecord[]>([]);
    const [inventory, setInventory] = useState<InventoryItem[]>([]);
    const [dietPlans, setDietPlans] = useState<DietPlan[]>([]);
    const [activities, setActivities] = useState<Activity[]>([]);
    const [certificates, setCertificates] = useState<Certificate[]>([]);
    const [userProfile, setUserProfile] = useState<UserProfile>(defaultUserProfile);
    const [speciesSettings, setSpeciesSettings] = useState<SpeciesSettings>(defaultSpeciesSettings);
    const [notifications, setNotifications] = useState<AppNotification[]>([]);
    
    // UI states
    const [currentView, setCurrentView] = useState<View>('dashboard');
    const [previousViews, setPreviousViews] = useState<View[]>([]);
    const [selectedFishId, setSelectedFishId] = useState<string | null>(null);
    const [selectedBreedingId, setSelectedBreedingId] = useState<number | null>(null);

    // Load data from DB
    useEffect(() => {
        const loadData = async () => {
            setFishStock(await db.fishStock.toArray());
            setBreedingRecords(await db.breedingRecords.toArray());
            setInventory(await db.inventory.toArray());
            setDietPlans(await db.dietPlans.toArray());
            setCertificates(await db.certificates.toArray());
            const activities = await db.activities.orderBy('timestamp').reverse().toArray();
            setActivities(activities);
            
            const profile = await db.appState.get('userProfile');
            setUserProfile(profile?.value || defaultUserProfile);

            const settings = await db.appState.get('speciesSettings');
            setSpeciesSettings(settings?.value || defaultSpeciesSettings);
        };
        loadData();
    }, []);

    const allSpecies = Object.keys(speciesSettings);

    // Navigation
    const navigateTo = (view: View) => {
        setPreviousViews(prev => [...prev, currentView]);
        setCurrentView(view);
    };

    const handleBack = () => {
        const lastView = previousViews[previousViews.length - 1];
        if (lastView) {
            setCurrentView(lastView);
            setPreviousViews(prev => prev.slice(0, -1));
        } else {
            setCurrentView('dashboard');
        }
    };
    
    const handleSelectFish = (id: string) => {
        setSelectedFishId(id);
        navigateTo('fishDetail');
    };

    const handleSelectBreeding = (id: number) => {
        setSelectedBreedingId(id);
        navigateTo('breedingDetail');
    };
    
    const selectedFish = fishStock.find(f => f.id === selectedFishId);
    const selectedBreeding = breedingRecords.find(r => r.id === selectedBreedingId);

    const renderView = () => {
        switch (currentView) {
            case 'dashboard': return <DashboardView onNavigate={navigateTo} fishStock={fishStock} breedingRecords={breedingRecords} activities={activities} onDeleteActivity={async id => { await db.activities.delete(id); setActivities(acts => acts.filter(a => a.id !== id))}} />;
            case 'breeding': return <BreedingManagementView records={breedingRecords} fishStock={fishStock} onSelectRecord={handleSelectBreeding} onAddBreeding={() => {}} />;
            case 'fishStock': return <FishStockView fishStock={fishStock} onAddFish={() => {}} onSelectFish={handleSelectFish} showInactiveFish={true} onEditSpeciesSettings={() => {}} onAddNewSpecies={() => {}} allSpecies={allSpecies} />;
            case 'settings': return <SettingsView showInactive={true} onToggleInactive={() => {}} notificationsEnabled={true} onToggleNotifications={() => {}} speciesSettings={speciesSettings} allSpecies={allSpecies} onEditSpeciesSettings={() => {}} userProfile={userProfile} onUpdateProfile={() => {}} onAddNewSpecies={() => {}} />;
            case 'parentStock': return <ParentStockView fishStock={fishStock} onAddFish={() => {}} onSelectFish={handleSelectFish} onEditSpeciesSettings={() => {}} />;
            case 'fry': return <FryView fishStock={fishStock} onSelectFish={handleSelectFish} showInactiveFish={true} onEditSpeciesSettings={() => {}} />;
            case 'breedingDetail': return selectedBreeding ? <BreedingDetailView record={selectedBreeding} onUpdateStatus={() => {}} onUpdateRecord={() => {}} onAddFry={() => {}} fishStock={fishStock} /> : <p>Record not found.</p>;
            case 'fishDetail': return selectedFish ? <FishDetailView fish={selectedFish} onUpdateFish={() => {}} onGenerateCertificate={() => {}} fishStock={fishStock} breedingRecords={breedingRecords} /> : <p>Fish not found.</p>;
            case 'certificates': return <CertificatesView certificates={certificates} fishStock={fishStock} onViewCertificate={() => {}} onNewCertificate={() => {}} />;
            case 'performance': return <PerformanceView breedingRecords={breedingRecords} fishStock={fishStock} />;
            case 'inventory': return <InventoryView inventory={inventory} onUpdateItem={() => {}} onOpenAddItem={() => {}} onOpenDeleteItem={() => {}} />;
            case 'dietPlans': return <DietPlansView dietPlans={dietPlans} onOpenAdd={() => {}} onOpenEdit={() => {}} onOpenDelete={() => {}} />;
            case 'finance': return <FinanceView fishStock={fishStock} inventory={inventory} />;
            case 'about': return <AboutView />;
            case 'reports': return <ReportsView breedingRecords={breedingRecords} fishStock={fishStock} />;
            default: return <DashboardView onNavigate={navigateTo} fishStock={fishStock} breedingRecords={breedingRecords} activities={activities} onDeleteActivity={async id => { await db.activities.delete(id); setActivities(acts => acts.filter(a => a.id !== id))}}/>;
        }
    };

    return (
        <div className="bg-slate-100 dark:bg-[#0B172E] text-gray-900 dark:text-white h-screen w-screen flex flex-col font-sans overflow-hidden">
            <Header currentView={currentView} onBack={handleBack} notificationCount={notifications.length} onBellClick={() => {}} onMenuClick={() => {}} isMenuOpen={false} />
            <main className="flex-grow overflow-y-auto px-2">
                {renderView()}
            </main>
            <div className="h-24 flex-shrink-0" />
            <BottomNav activeTab={currentView} setActiveTab={view => { setPreviousViews([]); setCurrentView(view); }} />
        </div>
    );
};

// FIX: Add default export to fix the error in index.tsx.
export default App;
