const TIME_SLOTS = [10,12,14,16,18];
const dateIds = ["sat1", "sun1", "sat2", "sun2"];
const NAMES = ["Klaus", "Sascha", "Sibi", "Simon", "Stefan"];

async function save(){
	const availability = await getAvailability();
	const otherVotes = removeVotersVotes(availability);
	const allVotes = addVotes(otherVotes);
	await send(allVotes);
	const dates = loadDatesFromView();
	updateVotes(dates, sumUpVotes(availability), availability);
}

function addVotes(otherVotes) {
	const name = document.getElementById('name').value;
	const votes = otherVotes;
	const nameData = {};
	const dates = loadDatesFromView();
	TIME_SLOTS.forEach((slot, i) => {
		dateIds.forEach((dateId, j) => {
			const label = document.getElementById('slot' + (slot - 10)/2 + dateId);
			const vote = label.querySelector('input:checked') ? 1 : 0;
			if (typeof nameData[dates[j]] === 'undefined')
				nameData[dates[j]] = [];
			nameData[dates[j]][i] = vote;
		});
	});
	votes[name] = nameData;
	return votes;
}

function loadDatesFromView() {
	const dates = [];
	const ths = document.getElementsByTagName('th');
	for(let th of ths) {
		if(th.id === 'timeslots') continue;
		const content = th.innerHTML;
		const year = content.slice(content.lastIndexOf('.') + 1, content.length);
		const month = content.slice(content.split('.', 2).join('.').length + 1, content.lastIndexOf('.'));
		const day = content.slice(content.split('.', 2).join('.').length -2, content.split('.', 2).join('.').length);
		dates.push(year + "-" + month + "-" + day);
	}
	return dates;
}

function removeVotersVotes(availability) {
	const name = document.getElementById('name').value
	delete availability[name];
	return availability;
}

function toggleResults() {
	const btns = document.getElementsByClassName("timeslot-btn");
	for(let btn of btns) {
		btn.classList.toggle("timeslot-btn-result");
	} 
}

async function fillTable() {
	const name = document.getElementById('name').value;
	const availability = await getAvailability();
	const ownVotes = availability[name];
	const sumOfVotes = sumUpVotes(availability);
	const dates = getTwoWeekends();
	fillTableHeader(dates, dateIds);
	fillTableRows(dates, dateIds, sumOfVotes, ownVotes, availability);
	setColors();
}

function fillTableHeader(dates, dateIds) {
	const tableHeader = document.getElementsByClassName('votingtable-header')[0];
	const tableHeaderTr = tableHeader.children[0];
	dates.forEach((date, index) => {
		const tableHeaderTh = document.createElement('th');
		tableHeaderTh.id = dateIds[index];
		const weekdayShort = new Date(date).getDay() === 6 ? "Sa." : "So.";
		const dateFormatted =
			date.slice(date.lastIndexOf('-')+1, date.length) + "." +
			date.slice(date.indexOf('-')+1, date.lastIndexOf('-')) + "." +
			date.slice(0, date.indexOf('-'));
		tableHeaderTh.innerHTML = weekdayShort + ",<br>" + dateFormatted;
		tableHeaderTr.appendChild(tableHeaderTh);
	});
}

function fillTableRows(dates, dateIds, sumOfVotes, ownVotes, availability) {
	const table = document.getElementsByClassName('votingtable')[0];
	const tbody = table.getElementsByTagName('tbody')[0];
	const slotSize = 2;
	const show_result = true;
	TIME_SLOTS.forEach((slot, i) => {
		const tr = document.createElement('tr');
		const tdSlot = document.createElement('td');
		tdSlot.id = "slot" + i;
		tdSlot.classList.add("timeslot-label");
		tdSlot.innerHTML = slot + ":00<br>-<br>" + (slot + slotSize) + ":00";
		tr.appendChild(tdSlot);
		dateIds.forEach((dateId, j) => {
			tr.appendChild(getSlot(sumOfVotes, ownVotes, dates[j], dateId, i, show_result, availability));
		});
		tbody.appendChild(tr);
	});
}

function getSlot(sumOfVotes, ownVotes, date, dateId, i, show_result, availability) {	
	const td = document.createElement('td');
	const label = document.createElement('label');
	let votes = 0;
	if(sumOfVotes && date && sumOfVotes[date] && sumOfVotes[date][i]) {
		votes = sumOfVotes[date][i];
	}
	label.id = "slot" + i + dateId;
	label.classList.add("timeslot-btn");

	if(show_result) {
		label.classList.add("timeslot-btn-result");
	}
	const saschaAvailable = isSaschaAvailable(date, i, availability);
	if(!saschaAvailable){
		label.classList.add("timeslot-btn-excluded");
	}

	let checked = false;
	if(ownVotes && date && ownVotes[date] && ownVotes[date][i]) {
		checked = !!ownVotes[date][i];
	}
	label.appendChild(getSlotInput(votes, checked));
	label.appendChild(addBlurbs(availability, date, i));
	td.appendChild(label);
	return td;
}

function isSaschaAvailable(date, slotIdx, availability) {
	return isVoterAvailable("Sascha", date, slotIdx, availability);
}

function isVoterAvailable(name, date, slotIdx, availability) {
	return availability?.[name]?.[date]?.[slotIdx] ?? false;
}

function addBlurbs(availability, date, i) {
	const div = document.createElement("div");
	div.classList.add("blurbs");
	NAMES.forEach(name => {
		const available = isVoterAvailable(name, date, i, availability);
		if (available) {
			const blurb = document.createElement('span');
			blurb.classList.add("blurb" + name);
			blurb.classList.add("blurb");
			div.appendChild(blurb);
		}
	});
	return div;
}

function getSlotInput(votes, checked) {
	const input = document.createElement('input');
	input.type = "checkbox";
	input.dataset.votes = votes;
	input.onclick = save;
	input.checked = checked;
	return input;
}

function updateVotes(dates, sumOfVotes, availability) {
	TIME_SLOTS.forEach((slot, i) => {
		dateIds.forEach((dateId, j) => {
			const label = document.getElementById("slot" + i + dateId);
			const blurbs = label.children[1];
			if (blurbs) label.removeChild(blurbs);
			console.log(availability, dates[j], i);
			label.appendChild(addBlurbs(availability, dates[j], i));
			const votes = sumOfVotes[dates[j]][i];
			const cell = document.getElementById('slot' + i + dateId);
			cell.children[0].dataset.votes = votes;
		});
	});
	setColors();
}

function getTwoWeekends() {
	const today = new Date();
	today.setDate(today.getDate() - Math.abs(1));
	const day = today.getDay(); // 0 = Sun, 6 = Sat

	const daysUntilSaturday = (6 - day + 7) % 7;
	const firstSaturday = new Date(today);
	firstSaturday.setDate(today.getDate() + daysUntilSaturday);

	const weekends = [];
	for (let i = 0; i < 2; i++) {
		const sat = new Date(firstSaturday);
		sat.setDate(firstSaturday.getDate() + i * 7);
		const sun = new Date(sat);
		sun.setDate(sat.getDate() + 1);

		weekends.push(
			formatLocal(sat),
			formatLocal(sun)
		);
	}
	return weekends;
}

function formatLocal(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function sumUpVotes(availability) {
	const names = Object.keys(availability);
	const sumOfVotes = {};
	names.forEach(name => {
		const namedAvailability = availability[name];
		const dates = Object.keys(namedAvailability);
		dates.forEach(date => {
			const votes = namedAvailability[date];
			let sumDateArray = sumOfVotes[date] ?? [];
			sumDateArray = votes.map((num, index) => num + (sumDateArray[index] ?? 0));
			sumOfVotes[date] = sumDateArray;
		});
	});
	return sumOfVotes;
}

async function getAvailability(){
	return await receive();
}

function getMockData() {
	const result = {};
	const dates = ["2026-02-14","2026-02-15","2026-02-21","2026-02-22"];
	const klausData = {};
	klausData[dates[0]] = [0,0,1,0,0];
	klausData[dates[1]] = [1,0,0,0,0];
	klausData[dates[2]] = [0,0,0,0,0];
	klausData[dates[3]] = [0,0,0,0,0];
	result["Klaus"] = klausData;
	const saschaData = {};
	saschaData[dates[0]] = [0,0,0,0,0];
	saschaData[dates[1]] = [1,1,0,0,0];
	saschaData[dates[2]] = [0,0,0,0,0];
	saschaData[dates[3]] = [0,0,0,0,0];
	result["Sascha"] = saschaData;
	const sibiData = {};
	sibiData[dates[0]] = [0,0,0,0,0];
	sibiData[dates[1]] = [1,1,1,1,1];
	sibiData[dates[2]] = [0,0,0,0,0];
	sibiData[dates[3]] = [0,0,0,0,0];
	result["Sibi"] = sibiData;
	const simonData = {};
	simonData[dates[0]] = [0,0,0,0,0];
	simonData[dates[1]] = [1,1,1,1,0];
	simonData[dates[2]] = [0,0,0,0,0];
	simonData[dates[3]] = [0,0,0,0,0];
	result["Simon"] = simonData;
	const stefanData = {};
	stefanData[dates[0]] = [0,0,0,0,0];
	stefanData[dates[1]] = [1,1,1,0,0];
	stefanData[dates[2]] = [0,0,0,0,0];
	stefanData[dates[3]] = [0,0,0,1,0];
	result["Stefan"] = stefanData;
	return result;
}

const colorMap = {
	0: '#a02020', // brown red
	1: '#a05020', // chocolate brown
	2: '#a08020', // dark goldenrod
	3: '#a3a310', // lime moss
	4: '#75A529', // lime moss
	5: '#20a020'  // medium jungle
};

function setColors() {
	document.querySelectorAll('.timeslot-btn').forEach(label => {
	  const input = label.children[0];
	  const votes = input.dataset.votes;
	  label.style.setProperty('--left-color', colorMap[votes] || 'blue');
	  label.style.setProperty('--right-color', '#20a020');
	  label.style.setProperty('--border-color', 'lightblue');
	});
}

function send(votes) {
	fetch('/api/data', {
		method: 'POST',
		headers: {'Content-Type': 'application/json'},
		body: JSON.stringify(votes)
	});
}

async function receive() {
	try {
		let response = await fetch('/api/data');
		if(!response.ok) {
			throw new Error('Network response was not ok');
		}
		return await response.json();
	} catch (error) {
		console.error('Error loading availability:', error);
	}
}

fillTable();
