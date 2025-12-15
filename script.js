// --- CONSTANTS AND GLOBAL STATE ---

const USER_WEIGHT_KG = 70; 

const MET_VALUES = {
    'Run': 8.0, 
    'Cycle': 7.5,
    'Weights': 6.0,
    'Walk': 3.5
};

const ACTIVITY_ICONS = {
    'Run': '🏃‍♂️',
    'Cycle': '🚴‍♀️',
    'Weights': '🏋️‍♀️',
    'Walk': '🚶‍♀️'
};

// Global arrays simulating database storage
let WORKOUTS = [
    { activity: 'Run', details: 'Morning Run - 3.2 km', time: '2 hours ago', icon: '🏃‍♂️' },
    { activity: 'Weights', details: 'Weight Training - Full Body', time: 'Yesterday', icon: '🏋️‍♀️' },
];

let ROUTINES = [
    { name: 'Full Body Beginner', exercises: [{ name: 'Squat', sets: 3, reps: 10, weight: 60 }, { name: 'Push-up', sets: 3, reps: 10, weight: 0 }] },
];

let exerciseIdCounter = 0; // Used for unique IDs in the Routine Builder


// --- VIEW SWITCHING LOGIC ---

/**
 * Switches between the main views (Dashboard, Profile, Workout Maker).
 * @param {string} viewId - The ID of the view container to show.
 */
function switchView(viewId) {
    const views = document.querySelectorAll('.view-container');
    views.forEach(view => {
        view.classList.add('hidden');
    });
    document.getElementById(viewId).classList.remove('hidden');
    
    // Cleanup/initial render specific to the Workout Maker view when entering
    if (viewId === 'workout-maker-view') {
        const routineForm = document.getElementById('routine-form');
        routineForm.reset();
        exerciseIdCounter = 0;
        renderExerciseList();
    }
}


// --- CORE LOGIC FUNCTIONS ---

/**
 * Calculates estimated calories burned using the MET formula.
 */
function calculateCalories(activity, durationMinutes) {
    const met = MET_VALUES[activity];
    
    if (!met || !durationMinutes || durationMinutes <= 0) {
        return 0;
    }

    const durationHours = durationMinutes / 60;
    // Formula: Kcal = (MET * Weight_kg * Duration_hours) * 1.05
    const caloriesBurned = (met * USER_WEIGHT_KG * durationHours) * 1.05;

    return Math.round(caloriesBurned);
}

/**
 * Updates the SVG Progress Ring based on percentage.
 */
function updateProgressRing(percent, svgId, valueText) {
    const svg = document.getElementById(svgId);
    if (!svg) return; 
    
    const circle = svg.querySelector('.ring-progress');
    const textElement = svg.querySelector('.progress-value');
    const labelElement = svg.nextElementSibling; 
    
    // r=52, Circumference ≈ 326.72
    const circumference = 326.72; 

    const normalizedPercent = Math.min(100, Math.max(0, percent));
    const offset = circumference - (normalizedPercent / 100) * circumference;

    circle.style.strokeDashoffset = offset;
    textElement.textContent = `${Math.round(normalizedPercent)}%`;
    if (labelElement && valueText) {
        labelElement.textContent = valueText;
    }
}

/**
 * Generates and displays the recent workout list on the Dashboard.
 */
function renderWorkoutList() {
    const listElement = document.querySelector('.workout-list');
    listElement.innerHTML = ''; // Clear existing list

    if (WORKOUTS.length === 0) {
        listElement.innerHTML = `<li class="workout-item no-data"><span class="details">Log your first activity!</span></li>`;
        return;
    }

    WORKOUTS.forEach(workout => {
        const listItem = document.createElement('li');
        listItem.classList.add('workout-item');
        listItem.innerHTML = `
            <span class="icon">${workout.icon}</span>
            <span class="details">${workout.details}</span>
            <span class="time">${workout.time}</span>
        `;
        listElement.appendChild(listItem);
    });
}

/**
 * Renders the dynamic input fields and recalculates calories in the Logging Modal.
 */
function renderDynamicMetrics(activity, durationMinutes = 0) {
    const container = document.getElementById('dynamic-metrics-field');
    const estimatedCalories = calculateCalories(activity, durationMinutes);
    let innerHTML = '';

    let calorieInput = `<input type="number" id="calories" placeholder="e.g., 300" value="${estimatedCalories}">`;

    if (activity === 'Run' || activity === 'Cycle' || activity === 'Walk') {
        innerHTML = `
            <div class="form-group">
                <label for="distance">Distance (km):</label>
                <input type="number" id="distance" placeholder="e.g., 5.0" step="0.1" required>
            </div>
            <div class="form-group">
                <label for="calories">Estimated Calories (Kcal):</label>
                ${calorieInput}
            </div>
        `;
    } else if (activity === 'Weights') {
        innerHTML = `
            <div class="form-group">
                <label for="set-count">Number of Sets:</label>
                <input type="number" id="set-count" placeholder="e.g., 10" min="1" required>
            </div>
            <div class="form-group">
                <label for="calories">Estimated Calories (Kcal):</label>
                ${calorieInput}
            </div>
        `;
    } else {
         innerHTML = `
            <div class="form-group" id="default-metric">
                <label for="calories">Calories Burned (manual/estimated):</label>
                ${calorieInput}
            </div>
        `;
    }

    container.innerHTML = innerHTML;
}

// --- WORKOUT MAKER SPECIFIC LOGIC ---

/**
 * Creates the HTML string for a single exercise input group.
 */
function createExerciseGroupHTML(id) {
    return `
        <div class="exercise-group" data-id="${id}">
            <div class="exercise-header">
                <input type="text" class="exercise-title-input" placeholder="Exercise Name (e.g., Squats)" required>
                <button type="button" class="remove-exercise-btn" data-id="${id}">&times;</button>
            </div>
            <div class="form-group-inline">
                <div class="form-group"><label>Sets</label><input type="number" class="exercise-sets" value="3" min="1" required></div>
                <div class="form-group"><label>Reps</label><input type="number" class="exercise-reps" value="10" min="1" required></div>
                <div class="form-group"><label>Weight (kg)</label><input type="number" class="exercise-weight" value="0" min="0" required></div>
            </div>
        </div>
    `;
}

/**
 * Adds a new, blank exercise group to the Routine Builder form.
 */
function addExercise() {
    exerciseIdCounter++;
    const exerciseList = document.getElementById('exercises-list');
    exerciseList.insertAdjacentHTML('beforeend', createExerciseGroupHTML(exerciseIdCounter));
    attachRemoveListeners(); // Re-attach listeners after adding new element
}

/**
 * Removes an exercise group from the Routine Builder form.
 */
function removeExercise(id) {
    const exerciseGroup = document.querySelector(`.exercise-group[data-id="${id}"]`);
    if (exerciseGroup) {
        exerciseGroup.remove();
    }
}

/**
 * Attaches click listeners to all current remove buttons.
 */
function attachRemoveListeners() {
    document.querySelectorAll('.remove-exercise-btn').forEach(button => {
        button.onclick = (e) => removeExercise(e.target.dataset.id);
    });
}

/**
 * Initial rendering function for the Routine Builder.
 */
function renderExerciseList() {
    const exerciseList = document.getElementById('exercises-list');
    exerciseList.innerHTML = ''; // Clear existing
    addExercise(); // Start with one blank exercise
}


// --- INITIALIZATION AND EVENT LISTENERS ---

document.addEventListener('DOMContentLoaded', () => {
    // 1. INITIAL RENDERING & SETUP
    renderWorkoutList(); // Populate the recent workouts list
    
    // Initial Progress Ring Setup
    const stepsData = { current: 7500, total: 10000 };
    const caloriesData = { current: 375, total: 500 };
    const minutesData = { current: 20, total: 30 };

    updateProgressRing((stepsData.current / stepsData.total) * 100, 'steps-ring-svg', `Steps (${stepsData.current.toLocaleString()}/${stepsData.total.toLocaleString()}k)`);
    updateProgressRing((caloriesData.current / caloriesData.total) * 100, 'calories-ring-svg', `Calories (${caloriesData.current}/${caloriesData.total})`);
    updateProgressRing((minutesData.current / minutesData.total) * 100, 'minutes-ring-svg', `Active Min (${minutesData.current}/${minutesData.total})`);
    
    document.getElementById('date').valueAsDate = new Date();


    // 2. ELEMENT FETCHING
    const modal = document.getElementById('workout-modal');
    const logButton = document.querySelector('.log-button');
    const closeModalButton = document.getElementById('close-modal');
    const activityButtons = document.querySelectorAll('.activity-btn');
    const loggingForm = document.getElementById('logging-form');
    const durationInput = document.getElementById('duration');
    const userInfoArea = document.querySelector('.user-info');
    const backButtonProfile = document.getElementById('back-to-dashboard');
    const backButtonMaker = document.getElementById('back-to-dashboard-from-maker');
    const profileForm = document.getElementById('profile-form');
    const routineForm = document.getElementById('routine-form');
    const addExerciseButton = document.getElementById('add-exercise-btn');
    
    let selectedActivity = null;

    // --- Dynamic Routine Maker Button Injection ---
    const quickActionSection = document.querySelector('.quick-action');
    const routineMakerBtn = document.createElement('button');
    routineMakerBtn.className = 'log-button';
    routineMakerBtn.textContent = '🛠️ Create Routine';
    routineMakerBtn.style.cssText = 'background-color: #f39c12; margin-top: 10px;';
    quickActionSection.appendChild(routineMakerBtn);
    // ----------------------------------------------


    // 3. VIEW CONTROLS & NAVIGATION
    userInfoArea.addEventListener('click', () => { switchView('profile-view'); });
    backButtonProfile.addEventListener('click', () => { switchView('dashboard-view'); });
    backButtonMaker.addEventListener('click', () => { switchView('dashboard-view'); }); 
    routineMakerBtn.addEventListener('click', () => { switchView('workout-maker-view'); });
    
    // Show/Hide Modal Logic
    logButton.addEventListener('click', () => { modal.style.display = 'block'; });
    closeModalButton.addEventListener('click', () => { 
        modal.style.display = 'none'; 
        loggingForm.reset(); 
        renderDynamicMetrics(null); 
        activityButtons.forEach(btn => btn.classList.remove('selected')); 
        selectedActivity = null;
    });
    window.addEventListener('click', (event) => { if (event.target === modal) { modal.style.display = 'none'; } });


    // 4. WORKOUT LOGGING MODAL LOGIC
    
    // Activity Picker Logic (Recalculates calories)
    activityButtons.forEach(button => {
        button.addEventListener('click', () => {
            activityButtons.forEach(btn => btn.classList.remove('selected'));
            button.classList.add('selected');
            selectedActivity = button.getAttribute('data-activity');
            const duration = parseFloat(durationInput.value) || 0;
            renderDynamicMetrics(selectedActivity, duration);
        });
    });

    // Duration Input Logic (Recalculates calories)
    durationInput.addEventListener('input', () => {
        if (selectedActivity) {
            const duration = parseFloat(durationInput.value) || 0;
            renderDynamicMetrics(selectedActivity, duration);
        }
    });

    // Workout Form Submission Logic
    loggingForm.addEventListener('submit', (event) => {
        event.preventDefault(); 
        if (!selectedActivity) { alert('Please select an Activity Type!'); return; }
        
        const duration = document.getElementById('duration').value;
        const finalCalories = document.getElementById('calories') ? document.getElementById('calories').value : 0;
        
        // Construct workout details string
        let workoutDetails = `${selectedActivity} - ${duration} min`;
        if (document.getElementById('distance')) {
            const distance = document.getElementById('distance').value;
            workoutDetails = `${selectedActivity} - ${distance} km`;
        }
        if (selectedActivity === 'Weights') {
             const sets = document.getElementById('set-count').value;
             workoutDetails = `Weights - ${sets} sets`;
        }

        const newWorkout = {
            activity: selectedActivity,
            details: workoutDetails,
            time: 'Just now', 
            icon: ACTIVITY_ICONS[selectedActivity] || '🔥',
            calories: finalCalories,
            duration: duration
        };

        // Add to state and re-render
        WORKOUTS.unshift(newWorkout); 
        renderWorkoutList();          

        alert(`Successfully logged ${newWorkout.activity} for ${newWorkout.duration} minutes, burning ~${newWorkout.calories} Kcal!`);
        modal.style.display = 'none';
        loggingForm.reset();
        renderDynamicMetrics(null);
        activityButtons.forEach(btn => btn.classList.remove('selected'));
        selectedActivity = null;
    });


    // 5. PROFILE FORM SUBMISSION
    profileForm.addEventListener('submit', (event) => {
        event.preventDefault();
        
        const name = document.getElementById('profile-name').value;
        const weight = document.getElementById('user-weight').value;
        const unit = document.querySelector('input[name="distance-unit"]:checked').value;

        // Update the dashboard header name for instant feedback
        document.querySelector('.user-info span').textContent = `Hello, ${name.split(' ')[0]}!`;
        
        // In a full application, USER_WEIGHT_KG would be updated and dashboard metrics re-rendered
        
        alert('Profile details saved successfully!');
        switchView('dashboard-view');
    });

    // 6. WORKOUT MAKER FORM LOGIC
    renderExerciseList(); 
    addExerciseButton.addEventListener('click', addExercise);

    // Routine Form Submission
    routineForm.addEventListener('submit', (event) => {
        event.preventDefault();
        
        const routineName = document.getElementById('routine-name').value;
        const exercises = [];
        let valid = true;

        document.querySelectorAll('.exercise-group').forEach(group => {
            const nameInput = group.querySelector('.exercise-title-input');
            if (!nameInput.value) {
                valid = false;
                nameInput.focus();
                return;
            }

            exercises.push({
                name: nameInput.value,
                sets: parseInt(group.querySelector('.exercise-sets').value),
                reps: parseInt(group.querySelector('.exercise-reps').value),
                weight: parseInt(group.querySelector('.exercise-weight').value)
            });
        });

        if (!valid) {
            alert('Please ensure all exercises have a name.');
            return;
        }

        if (exercises.length === 0) {
            alert('Please add at least one exercise to save the routine.');
            return;
        }

        const newRoutine = { name: routineName, exercises: exercises };
        ROUTINES.push(newRoutine); // Save to the global state

        alert(`Routine "${routineName}" saved successfully with ${exercises.length} exercises!`);
        
        switchView('dashboard-view');
    });
});