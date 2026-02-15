export function template(name) {
  return `
<!DOCTYPE html>
<html>
	<head>
		<title>Probetermine</title>
		<link rel="stylesheet" href="/styles.css">
	</head>
	<body>
		<div class="pagecontainer">
			<input id="name" hidden value="${name}"/>
			<table class="votingtable">
				<thead class="votingtable-header">
					<tr>
						<th id="timeslots"><a id="toggleResults-btn" onclick="toggleResults()"><span class="toggle_results_btn"/></a></th>
					</tr>
				</thead>
				<tbody>
				</tbody>
			</table>
		</div>
	</body>
	<script src="/client.js" defer></script>
</html>
`;
}
