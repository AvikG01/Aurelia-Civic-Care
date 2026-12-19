const path = require('path');
const dotenv = require('dotenv');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

dotenv.config({ path: path.join(__dirname, '.env') });

const Users = require('./models/User');
const Schedule = require('./models/Schedule');
const Invoices = require('./models/Invoice');

/**
 * Format a Date object as YYYY-MM-DD in UTC.
 */
function formatDate(date) {
	return date.toISOString().split('T')[0];
}

/**
 * Return a Date shifted by a number of days from a base date.
 */
function addDays(baseDate, days) {
	const d = new Date(baseDate);
	d.setDate(d.getDate() + days);
	return d;
}

/**
 * Compute Monday-Sunday bounds and week number for a given date.
 */
function getWeekRange(referenceDate) {
	const wDate = new Date(referenceDate);
	const dDay = wDate.getDay() > 0 ? wDate.getDay() : 7;
	const firstDayOffset = wDate.getDate() - dDay + 1;
	const firstDayWeek = new Date(wDate);
	firstDayWeek.setDate(firstDayOffset);
	const lastDayWeek = new Date(firstDayWeek);
	lastDayWeek.setDate(firstDayWeek.getDate() + 6);

	const firstJanuary = new Date(firstDayWeek.getFullYear(), 0, 1);
	const dayNr = Math.ceil((firstDayWeek - firstJanuary) / (24 * 60 * 60 * 1000));
	const week = String(Math.ceil((dayNr + firstJanuary.getDay()) / 7));

	return {
		start_date: formatDate(firstDayWeek),
		end_date: formatDate(lastDayWeek),
		week,
	};
}

/**
 * Build a 7-day shift map (5 caregivers per day) from at least 7 active caregivers.
 */
function buildWeeklySchedule(activeCaregivers, shiftOffset = 0) {
	const scheduleMap = {};
	let cursor = shiftOffset % activeCaregivers.length;

	for (let day = 0; day < 7; day++) {
		const staffs = [];
		for (let slot = 0; slot < 5; slot++) {
			const cg = activeCaregivers[cursor];
			staffs.push({
				name: `${cg.first_name} ${cg.last_name}`,
				email: cg.email,
			});
			cursor = (cursor + 1) % activeCaregivers.length;
		}
		scheduleMap[day] = staffs;
	}

	return scheduleMap;
}

/**
 * Build sample users, schedules, and invoices matching the ECMS Mongoose schemas and frontend views.
 */
async function buildSampleData() {
	const now = new Date();
	const validStart = formatDate(addDays(now, -90));
	const validEnd = formatDate(addDays(now, 275));
	const expiredStart = formatDate(addDays(now, -420));
	const expiredEnd = formatDate(addDays(now, -60));

	const salt = await bcrypt.genSalt(10);
	const hashPassword = (plain) => bcrypt.hash(plain, salt);

	const [adminPassword, caregiverPassword, clientPassword] = await Promise.all([
		hashPassword('admin123'),
		hashPassword('caregiver123'),
		hashPassword('client123'),
	]);

	const users = [
		{
			email: 'admin@ecms.com',
			first_name: 'Abdulhamid',
			last_name: 'Tukur',
			dob: '1988-10-03',
			role: 'admin',
			description: 'System Administrator overseeing elderly care operations and staff schedules.',
			address: '98 Ahmadu Zubairu Way, Central District',
			phone: '09094252810',
			status: 'active',
			staff_type: 'Permanent',
			password: adminPassword,
			Contracts: [
				{
					start_date: validStart,
					end_date: validEnd,
					description: 'Administrator Management Agreement',
				},
			],
			NextOfKin: {
				name: 'Amina Tukur',
				phone: '08031112233',
				address: '98 Ahmadu Zubairu Way, Central District',
				relationship: 'Spouse',
			},
			EmergencyContact: {
				name: 'Ibrahim Tukur',
				phone: '08034445566',
				address: '14 Unity Crescent',
				relationship: 'Sibling',
			},
		},
		// 7 active caregivers (required by /api/schedule/add_schedule) + 1 inactive caregiver
		{
			email: 'caregiver@ecms.com',
			first_name: 'Sarah',
			last_name: 'Jenkins',
			dob: '1991-04-12',
			role: 'caregiver',
			description: 'Lead geriatric nurse specializing in dementia and mobility support.',
			address: '24 Maplewood Avenue',
			phone: '08021001001',
			status: 'active',
			staff_type: 'Permanent',
			password: caregiverPassword,
			Contracts: [
				{
					start_date: validStart,
					end_date: validEnd,
					description: 'Full-Time Senior Caregiver Contract',
				},
			],
			NextOfKin: {
				name: 'David Jenkins',
				phone: '08029001001',
				address: '24 Maplewood Avenue',
				relationship: 'Spouse',
			},
			EmergencyContact: {
				name: 'Claire Jenkins',
				phone: '08029001002',
				address: '19 Oakridge Lane',
				relationship: 'Sister',
			},
		},
		{
			email: 'caregiver2@ecms.com',
			first_name: 'Marcus',
			last_name: 'Okafor',
			dob: '1989-08-21',
			role: 'caregiver',
			description: 'Certified nursing assistant focused on physical rehabilitation.',
			address: '12 Riverview Close',
			phone: '08021001002',
			status: 'active',
			staff_type: 'Permanent',
			password: caregiverPassword,
			Contracts: [
				{
					start_date: validStart,
					end_date: validEnd,
					description: 'Permanent Caregiver Employment Contract',
				},
			],
			NextOfKin: {
				name: 'Ngozi Okafor',
				phone: '08029001003',
				address: '12 Riverview Close',
				relationship: 'Mother',
			},
			EmergencyContact: {
				name: 'Chidi Okafor',
				phone: '08029001004',
				address: '8 Harbor Street',
				relationship: 'Brother',
			},
		},
		{
			email: 'caregiver3@ecms.com',
			first_name: 'Elena',
			last_name: 'Morales',
			dob: '1993-02-17',
			role: 'caregiver',
			description: 'Medication management and nutrition care specialist.',
			address: '45 Cedar Park Road',
			phone: '08021001003',
			status: 'active',
			staff_type: 'Permanent',
			password: caregiverPassword,
			Contracts: [
				{
					start_date: validStart,
					end_date: validEnd,
					description: 'Residential Care Specialist Agreement',
				},
			],
			NextOfKin: {
				name: 'Carlos Morales',
				phone: '08029001005',
				address: '45 Cedar Park Road',
				relationship: 'Father',
			},
			EmergencyContact: {
				name: 'Sofia Morales',
				phone: '08029001006',
				address: '45 Cedar Park Road',
				relationship: 'Sister',
			},
		},
		{
			email: 'caregiver4@ecms.com',
			first_name: 'Daniel',
			last_name: 'Mensah',
			dob: '1990-11-05',
			role: 'caregiver',
			description: 'Overnight elder care and vital signs monitoring specialist.',
			address: '78 Pinecrest Drive',
			phone: '08021001004',
			status: 'active',
			staff_type: 'Contract',
			password: caregiverPassword,
			Contracts: [
				{
					start_date: validStart,
					end_date: validEnd,
					description: 'Night Shift Caregiver Contract',
				},
			],
			NextOfKin: {
				name: 'Grace Mensah',
				phone: '08029001007',
				address: '78 Pinecrest Drive',
				relationship: 'Spouse',
			},
			EmergencyContact: {
				name: 'Kwame Mensah',
				phone: '08029001008',
				address: '33 Sunrise Avenue',
				relationship: 'Brother',
			},
		},
		{
			email: 'caregiver5@ecms.com',
			first_name: 'Priya',
			last_name: 'Nair',
			dob: '1994-06-29',
			role: 'caregiver',
			description: 'Occupational therapy aide and daily companionship caregiver.',
			address: '101 Willow Court',
			phone: '08021001005',
			status: 'active',
			staff_type: 'Permanent',
			password: caregiverPassword,
			Contracts: [
				{
					start_date: validStart,
					end_date: validEnd,
					description: 'Full-Time Caregiver Agreement',
				},
			],
			NextOfKin: {
				name: 'Ramesh Nair',
				phone: '08029001009',
				address: '101 Willow Court',
				relationship: 'Father',
			},
			EmergencyContact: {
				name: 'Ananya Nair',
				phone: '08029001010',
				address: '101 Willow Court',
				relationship: 'Mother',
			},
		},
		{
			email: 'caregiver6@ecms.com',
			first_name: 'Hannah',
			last_name: 'Alvarez',
			dob: '1992-09-14',
			role: 'caregiver',
			description: 'Post-surgery recovery and assisted living caregiver.',
			address: '62 Meadowbrook Terrace',
			phone: '08021001006',
			status: 'active',
			staff_type: 'Permanent',
			password: caregiverPassword,
			Contracts: [
				{
					start_date: expiredStart,
					end_date: expiredEnd,
					description: 'Prior Annual Caregiver Contract (Pending Renewal)',
				},
			],
			NextOfKin: {
				name: 'Mateo Alvarez',
				phone: '08029001011',
				address: '62 Meadowbrook Terrace',
				relationship: 'Spouse',
			},
			EmergencyContact: {
				name: 'Lucia Alvarez',
				phone: '08029001012',
				address: '15 Garden Way',
				relationship: 'Mother',
			},
		},
		{
			email: 'caregiver7@ecms.com',
			first_name: 'Samuel',
			last_name: 'Bello',
			dob: '1987-01-23',
			role: 'caregiver',
			description: 'Senior palliative care and mobility assistance coordinator.',
			address: '19 Acacia Boulevard',
			phone: '08021001007',
			status: 'active',
			staff_type: 'Permanent',
			password: caregiverPassword,
			Contracts: [
				{
					start_date: validStart,
					end_date: validEnd,
					description: 'Senior Palliative Caregiver Contract',
				},
			],
			NextOfKin: {
				name: 'Zainab Bello',
				phone: '08029001013',
				address: '19 Acacia Boulevard',
				relationship: 'Spouse',
			},
			EmergencyContact: {
				name: 'Musa Bello',
				phone: '08029001014',
				address: '40 Unity Road',
				relationship: 'Brother',
			},
		},
		{
			email: 'caregiver8@ecms.com',
			first_name: 'Rebecca',
			last_name: 'Cole',
			dob: '1995-12-03',
			role: 'caregiver',
			description: 'Part-time relief caregiver currently on sabbatical.',
			address: '5 Elmwood Close',
			phone: '08021001008',
			status: 'inactive',
			staff_type: 'Contract',
			password: caregiverPassword,
			Contracts: [],
			NextOfKin: {
				name: 'Thomas Cole',
				phone: '08029001015',
				address: '5 Elmwood Close',
				relationship: 'Father',
			},
			EmergencyContact: {
				name: 'Martha Cole',
				phone: '08029001016',
				address: '5 Elmwood Close',
				relationship: 'Mother',
			},
		},
		// Clients (Elderly Residents)
		{
			email: 'client@ecms.com',
			first_name: 'Eleanor',
			last_name: 'Vance',
			dob: '1945-07-19',
			role: 'client',
			description: 'Requires morning mobility support and daily blood pressure check.',
			address: 'Suite 104, Silver Oaks Residence',
			phone: '08032002001',
			status: 'active',
			password: clientPassword,
			Medical: {
				blood_group: 'O+',
				genotype: 'AA',
				allergy: 'Penicillin',
				others: 'Mild hypertension; low-sodium diet recommended.',
			},
			Contracts: [
				{
					start_date: validStart,
					end_date: validEnd,
					description: 'Comprehensive Assisted Living Care Package',
				},
			],
			NextOfKin: {
				name: 'Richard Vance',
				phone: '08039002001',
				address: '88 Lakeview Estate',
				relationship: 'Son',
			},
			EmergencyContact: {
				name: 'Laura Vance',
				phone: '08039002002',
				address: '88 Lakeview Estate',
				relationship: 'Daughter-in-law',
			},
		},
		{
			email: 'client2@ecms.com',
			first_name: 'Arthur',
			last_name: 'Pendelton',
			dob: '1942-03-08',
			role: 'client',
			description: 'Post-hip replacement physiotherapy and companionship.',
			address: 'Suite 201, Silver Oaks Residence',
			phone: '08032002002',
			status: 'active',
			password: clientPassword,
			Medical: {
				blood_group: 'A+',
				genotype: 'AA',
				allergy: 'None',
				others: 'Uses walker for outdoor walks; diabetic-friendly meals.',
			},
			Contracts: [
				{
					start_date: validStart,
					end_date: validEnd,
					description: 'Physiotherapy & Residential Care Plan',
				},
			],
			NextOfKin: {
				name: 'Emily Pendelton',
				phone: '08039002003',
				address: '17 Crescent Hill',
				relationship: 'Daughter',
			},
			EmergencyContact: {
				name: 'George Pendelton',
				phone: '08039002004',
				address: '44 Brookside Lane',
				relationship: 'Brother',
			},
		},
		{
			email: 'client3@ecms.com',
			first_name: 'Margaret',
			last_name: 'Adeyemi',
			dob: '1948-11-27',
			role: 'client',
			description: 'Memory care support and structured evening routine.',
			address: 'Suite 108, Silver Oaks Residence',
			phone: '08032002003',
			status: 'active',
			password: clientPassword,
			Medical: {
				blood_group: 'B+',
				genotype: 'AS',
				allergy: 'Sulfa drugs',
				others: 'Early-stage memory support; enjoys music therapy.',
			},
			Contracts: [
				{
					start_date: expiredStart,
					end_date: expiredEnd,
					description: 'Annual Memory Care Agreement (Due for Renewal)',
				},
			],
			NextOfKin: {
				name: 'Tunde Adeyemi',
				phone: '08039002005',
				address: '51 Victoria Avenue',
				relationship: 'Son',
			},
			EmergencyContact: {
				name: 'Folake Adeyemi',
				phone: '08039002006',
				address: '51 Victoria Avenue',
				relationship: 'Daughter',
			},
		},
		{
			email: 'client4@ecms.com',
			first_name: 'Walter',
			last_name: 'Kowalski',
			dob: '1940-05-11',
			role: 'client',
			description: 'Cardiac monitoring and assisted daily living.',
			address: 'Suite 302, Silver Oaks Residence',
			phone: '08032002004',
			status: 'active',
			password: clientPassword,
			Medical: {
				blood_group: 'AB+',
				genotype: 'AA',
				allergy: 'Shellfish',
				others: 'Pacemaker check every quarter.',
			},
			Contracts: [
				{
					start_date: validStart,
					end_date: validEnd,
					description: '24/7 Specialized Cardiac Care Plan',
				},
			],
			NextOfKin: {
				name: 'Anna Kowalski',
				phone: '08039002007',
				address: '29 Birchwood Street',
				relationship: 'Daughter',
			},
			EmergencyContact: {
				name: 'Peter Kowalski',
				phone: '08039002008',
				address: '29 Birchwood Street',
				relationship: 'Son',
			},
		},
		{
			email: 'client5@ecms.com',
			first_name: 'Beatrice',
			last_name: 'Chen',
			dob: '1950-09-02',
			role: 'client',
			description: 'Newly onboarded resident awaiting care plan finalization.',
			address: 'Suite 115, Silver Oaks Residence',
			phone: '08032002005',
			status: 'active',
			password: clientPassword,
			Medical: {
				blood_group: 'O-',
				genotype: 'AA',
				allergy: 'Latex',
				others: 'Mild arthritis; prefers morning stretching.',
			},
			Contracts: [],
			NextOfKin: {
				name: 'Kevin Chen',
				phone: '08039002009',
				address: '72 Magnolia Way',
				relationship: 'Son',
			},
			EmergencyContact: {
				name: 'Mei Chen',
				phone: '08039002010',
				address: '72 Magnolia Way',
				relationship: 'Daughter',
			},
		},
	];

	const activeCaregivers = users.filter(
		(u) => u.role === 'caregiver' && u.status === 'active'
	);

	const currentWeek = getWeekRange(now);
	const nextWeek = getWeekRange(addDays(now, 7));

	const schedules = [
		{
			...currentWeek,
			schedule: buildWeeklySchedule(activeCaregivers, 0),
		},
		{
			...nextWeek,
			schedule: buildWeeklySchedule(activeCaregivers, 2),
		},
	];

	const invoices = [
		{
			email: 'client@ecms.com',
			amount: 1850,
			description: 'Monthly Comprehensive Assisted Living Care Package - Current Cycle',
			date_created: addDays(now, -15),
		},
		{
			email: 'client@ecms.com',
			amount: 320,
			description: 'Physical Therapy & Prescription Delivery Fee',
			date_created: addDays(now, -3),
		},
		{
			email: 'client2@ecms.com',
			amount: 2100,
			description: 'Physiotherapy & Residential Care Plan - Monthly Invoice',
			date_created: addDays(now, -10),
		},
		{
			email: 'client3@ecms.com',
			amount: 2400,
			description: 'Specialized Memory Care Program - Monthly Invoice',
			date_created: addDays(now, -8),
		},
		{
			email: 'client4@ecms.com',
			amount: 2750,
			description: '24/7 Cardiac Monitoring & Assisted Living Package',
			date_created: addDays(now, -5),
		},
		{
			email: 'caregiver@ecms.com',
			amount: 450,
			description: 'Continuing Geriatric Care Certification Reimbursement',
			date_created: addDays(now, -2),
		},
	];

	return { users, schedules, invoices };
}

/**
 * Migrate MongoDB database with sample users, schedules, and invoices.
 * Idempotent by default; pass { reset: true } to clear collections before seeding.
 */
async function migrateDatabase(options = {}) {
	const { reset = false } = options;
	const mongoUri = process.env.mongoURL || 'mongodb://localhost:27017/ecms';
	const shouldManageConnection = mongoose.connection.readyState === 0;

	if (shouldManageConnection) {
		await mongoose.connect(mongoUri, {
			useNewUrlParser: true,
			useUnifiedTopology: true,
			useFindAndModify: false,
			useCreateIndex: true,
		});
	}

	try {
		if (reset) {
			await Promise.all([
				Users.deleteMany({}),
				Schedule.deleteMany({}),
				Invoices.deleteMany({}),
			]);
		}

		const { users, schedules, invoices } = await buildSampleData();

		let usersInserted = 0;
		let usersSkipped = 0;
		for (const userData of users) {
			const exists = await Users.findOne({ email: userData.email });
			if (exists) {
				usersSkipped++;
			} else {
				await Users.create(userData);
				usersInserted++;
			}
		}

		let schedulesInserted = 0;
		let schedulesSkipped = 0;
		for (const schData of schedules) {
			const exists = await Schedule.findOne({
				start_date: schData.start_date,
				week: schData.week,
			});
			if (exists) {
				schedulesSkipped++;
			} else {
				await Schedule.create(schData);
				schedulesInserted++;
			}
		}

		let invoicesInserted = 0;
		let invoicesSkipped = 0;
		for (const invData of invoices) {
			const exists = await Invoices.findOne({
				email: invData.email,
				description: invData.description,
			});
			if (exists) {
				invoicesSkipped++;
			} else {
				await Invoices.create(invData);
				invoicesInserted++;
			}
		}

		const summary = {
			mongoUri,
			users: { inserted: usersInserted, skipped: usersSkipped, total: await Users.countDocuments() },
			schedules: { inserted: schedulesInserted, skipped: schedulesSkipped, total: await Schedule.countDocuments() },
			invoices: { inserted: invoicesInserted, skipped: invoicesSkipped, total: await Invoices.countDocuments() },
		};

		return summary;
	} finally {
		if (shouldManageConnection) {
			await mongoose.connection.close();
		}
	}
}

if (require.main === module) {
	const reset = process.argv.includes('--reset');
	migrateDatabase({ reset })
		.then((summary) => {
			console.log('Database migration completed successfully:');
			console.log(JSON.stringify(summary, null, 2));
			process.exit(0);
		})
		.catch((err) => {
			console.error('Database migration failed:', err);
			process.exit(1);
		});
}

module.exports = { migrateDatabase, buildSampleData };
