// Academic Progress Tracker - Main Application Logic

// Global variables
let subjects = [];
let addedSubjects = [];
let selectedSubject = null;

// Block requirements
const blockRequirements = {
    compulsory: 18,
    comp_elective_i: 6,
    comp_elective_ii: 36,
    specialisation: 12,
    optional: 18,
    thesis: 30
};

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    loadSubjects();
    setupEventListeners();
});

// Load subjects from CSV
function loadSubjects() {
    Papa.parse('data/subjects.csv', {
        download: true,
        header: true,
        skipEmptyLines: true,
        complete: function(results) {
            subjects = results.data;
            console.log('Loaded subjects from CSV:', subjects.length);
        },
        error: function(error) {
            console.error('Error loading CSV:', error);
            showAlert('Error loading subjects database. Please make sure the data/subjects.csv file exists and the app is served from a web server.', 'danger');
        }
    });
}

// Setup event listeners
function setupEventListeners() {
    const searchInput = document.getElementById('subjectSearch');
    const addButton = document.getElementById('addSubject');
    const cancelButton = document.getElementById('cancelAdd');
    const exportButton = document.getElementById('exportReport');

    // Subject search with autocomplete
    searchInput.addEventListener('input', function() {
        const query = this.value.toLowerCase().trim();
        if (query.length > 1) {
            showSearchResults(query);
        } else if (query.length === 0) {
            showAllSubjects(); // Show all when empty
        } else {
            hideSearchResults();
        }
    });

    // Show all subjects when focusing on empty input
    searchInput.addEventListener('focus', function() {
        if (this.value.trim() === '') {
            showAllSubjects();
        }
    });

    // Hide search results when clicking outside
    document.addEventListener('click', function(e) {
        if (!e.target.closest('#subjectSearch') && !e.target.closest('#searchResults')) {
            hideSearchResults();
        }
    });

    // Handle backspace/delete to show all subjects when input becomes empty
    searchInput.addEventListener('keyup', function(e) {
        if (this.value.trim() === '' && document.activeElement === this) {
            showAllSubjects();
        }
    });

    // Add subject button
    addButton.addEventListener('click', addSelectedSubject);
    
    // Cancel add button
    cancelButton.addEventListener('click', cancelAddSubject);

    // Export report button
    exportButton.addEventListener('click', exportReport);
}

// Show all available subjects
function showAllSubjects() {
    const resultsDiv = document.getElementById('searchResults');
    
    // Filter subjects that haven't been added yet
    const availableSubjects = subjects.filter(subject => 
        subject.name && !isSubjectAlreadyAdded(subject.name)
    );

    if (availableSubjects.length === 0) {
        resultsDiv.innerHTML = '<div class="search-result-item"><div class="search-result-name">All subjects have been added!</div></div>';
        resultsDiv.style.display = 'block';
        return;
    }

    // Build results HTML - limit to first 12 for better UX
    let resultsHTML = '';
    availableSubjects.slice(0, 12).forEach(subject => {
        resultsHTML += `
            <div class="search-result-item" onclick="selectSubject('${subject.name}')">
                <div class="search-result-name">${subject.name}</div>
                <div class="search-result-credits">${subject.credits} credits</div>
            </div>
        `;
    });

    // Add indicator if there are more subjects
    if (availableSubjects.length > 12) {
        resultsHTML += `
            <div class="search-result-item" style="font-style: italic; color: #6c757d; cursor: default;">
                <div class="search-result-name">... and ${availableSubjects.length - 12} more subjects</div>
                <div class="search-result-credits">Start typing to search</div>
            </div>
        `;
    }

    resultsDiv.innerHTML = resultsHTML;
    resultsDiv.style.display = 'block';
}

// Show search results
function showSearchResults(query) {
    const resultsDiv = document.getElementById('searchResults');
    
    // Filter subjects based on query
    const filteredSubjects = subjects.filter(subject => 
        subject.name && subject.name.toLowerCase().includes(query) &&
        !isSubjectAlreadyAdded(subject.name)
    );

    if (filteredSubjects.length === 0) {
        resultsDiv.style.display = 'none';
        return;
    }

    // Build results HTML
    let resultsHTML = '';
    filteredSubjects.slice(0, 8).forEach(subject => {
        resultsHTML += `
            <div class="search-result-item" onclick="selectSubject('${subject.name}')">
                <div class="search-result-name">${subject.name}</div>
                <div class="search-result-credits">${subject.credits} credits</div>
            </div>
        `;
    });

    resultsDiv.innerHTML = resultsHTML;
    resultsDiv.style.display = 'block';
}

// Hide search results
function hideSearchResults() {
    document.getElementById('searchResults').style.display = 'none';
}

// Check if subject is already added
function isSubjectAlreadyAdded(subjectName) {
    return addedSubjects.some(item => item.subject.name === subjectName);
}

// Select a subject from search results
function selectSubject(subjectName) {
    selectedSubject = subjects.find(s => s.name === subjectName);
    
    if (!selectedSubject) return;

    // Fill search input
    document.getElementById('subjectSearch').value = selectedSubject.name;
    hideSearchResults();

    // Get available blocks for this subject
    const availableBlocks = getAvailableBlocks(selectedSubject);

    if (availableBlocks.length === 1) {
        // Auto-assign if only one option
        addSubjectToBlock(selectedSubject, availableBlocks[0]);
    } else if (availableBlocks.length > 1) {
        // Show block selection
        showBlockSelection(availableBlocks);
    } else {
        showAlert('This subject cannot be assigned to any block', 'warning');
    }
}

// Get available blocks for a subject
function getAvailableBlocks(subject) {
    const blocks = [];
    
    if (subject.compulsory === '1') blocks.push('compulsory');
    if (subject.comp_elective_i === '1') blocks.push('comp_elective_i');
    if (subject.comp_elective_ii === '1') blocks.push('comp_elective_ii');
    if (subject.comp_elective_ii_seminar === '1') blocks.push('comp_elective_ii');
    if (subject.quantitative_spec === '1') blocks.push('specialisation');
    if (subject.agricultural_spec === '1') blocks.push('specialisation');
    if (subject.optional_area === '1') blocks.push('optional');
    if (subject.thesis === '1') blocks.push('thesis');
    
    return blocks;
}

// Show block selection dropdown
function showBlockSelection(availableBlocks) {
    const blockSelect = document.getElementById('blockSelect');
    const assignmentDiv = document.getElementById('blockAssignment');
    
    // Clear and populate options
    blockSelect.innerHTML = '<option value="">Select block...</option>';
    
    const blockNames = {
        compulsory: 'Compulsory Subjects',
        comp_elective_i: 'Compulsory Elective I',
        comp_elective_ii: 'Compulsory Elective II',
        specialisation: 'Specialisation',
        optional: 'Optional Area',
        thesis: 'Master\'s Thesis'
    };

    availableBlocks.forEach(block => {
        blockSelect.innerHTML += `<option value="${block}">${blockNames[block]}</option>`;
    });

    assignmentDiv.style.display = 'block';
}

// Add selected subject to chosen block
function addSelectedSubject() {
    const blockSelect = document.getElementById('blockSelect');
    const selectedBlock = blockSelect.value;

    if (!selectedBlock || !selectedSubject) {
        showAlert('Please select a block', 'warning');
        return;
    }

    addSubjectToBlock(selectedSubject, selectedBlock);
}

// Add subject to block
function addSubjectToBlock(subject, block) {
    // Add to added subjects list
    addedSubjects.push({
        subject: subject,
        block: block,
        id: Date.now() // Simple ID for removal
    });

    // Update UI
    clearSearchInput();
    hideBlockSelection();
    updateAddedSubjectsList();
    updateProgressDashboard();
    
    showAlert(`${subject.name} added to ${getBlockDisplayName(block)}`, 'success');
}

// Get display name for block
function getBlockDisplayName(block) {
    const names = {
        compulsory: 'Compulsory Subjects',
        comp_elective_i: 'Compulsory Elective I',
        comp_elective_ii: 'Compulsory Elective II',
        specialisation: 'Specialisation',
        optional: 'Optional Area',
        thesis: 'Master\'s Thesis'
    };
    return names[block] || block;
}

// Cancel adding subject
function cancelAddSubject() {
    clearSearchInput();
    hideBlockSelection();
    selectedSubject = null;
}

// Clear search input
function clearSearchInput() {
    document.getElementById('subjectSearch').value = '';
}

// Hide block selection
function hideBlockSelection() {
    document.getElementById('blockAssignment').style.display = 'none';
}

// Update added subjects list
function updateAddedSubjectsList() {
    const container = document.getElementById('addedSubjects');
    
    if (addedSubjects.length === 0) {
        container.innerHTML = '<p class="text-muted">No subjects added yet</p>';
        return;
    }

    let html = '';
    addedSubjects.forEach(item => {
        html += `
            <div class="subject-item ${item.block}">
                <div class="subject-info">
                    <p class="subject-name">${item.subject.name}</p>
                    <p class="subject-details">${item.subject.credits}C - ${getBlockDisplayName(item.block)}</p>
                </div>
                <div class="subject-actions">
                    <button class="btn btn-outline-danger btn-sm-custom" onclick="removeSubject(${item.id})">
                        ✕
                    </button>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

// Remove subject
function removeSubject(id) {
    addedSubjects = addedSubjects.filter(item => item.id !== id);
    updateAddedSubjectsList();
    updateProgressDashboard();
    showAlert('Subject removed', 'info');
}

// Update progress dashboard
function updateProgressDashboard() {
    // Calculate credits by block
    const blockCredits = {
        compulsory: 0,
        comp_elective_i: 0,
        comp_elective_ii: 0,
        specialisation: 0,
        optional: 0,
        thesis: 0
    };

    addedSubjects.forEach(item => {
        blockCredits[item.block] += parseInt(item.subject.credits) || 0;
    });

    // Update each block's progress
    Object.keys(blockCredits).forEach(block => {
        const completed = blockCredits[block];
        const required = blockRequirements[block];
        const percentage = Math.min((completed / required) * 100, 100);

        // Update progress bar
        const progressBar = document.getElementById(`progress-${block}`);
        if (progressBar) {
            progressBar.style.width = percentage + '%';
            progressBar.textContent = Math.round(percentage) + '%';
        }

        // Update text
        const textElement = document.getElementById(`text-${block}`);
        if (textElement) {
            let additionalText = '';
            if (block === 'comp_elective_ii') {
                additionalText = ' (including 6C seminar)';
            }
            textElement.textContent = `${completed} / ${required} credits${additionalText}`;
        }
    });

    // Update overall progress
    const totalCompleted = Object.values(blockCredits).reduce((sum, credits) => sum + credits, 0);
    const totalRequired = Object.values(blockRequirements).reduce((sum, credits) => sum + credits, 0);
    const overallPercentage = Math.min((totalCompleted / totalRequired) * 100, 100);

    document.getElementById('overallProgress').style.width = overallPercentage + '%';
    document.getElementById('overallProgress').textContent = Math.round(overallPercentage) + '%';
    document.getElementById('overallText').textContent = `${totalCompleted} / ${totalRequired} credits completed`;
}

// Show alert message
function showAlert(message, type) {
    // Create alert element
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type} alert-dismissible fade show alert-custom`;
    alertDiv.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;

    // Insert at top of container
    const container = document.querySelector('.container-fluid');
    container.insertBefore(alertDiv, container.firstChild.nextSibling);

    // Auto-dismiss after 3 seconds
    setTimeout(() => {
        if (alertDiv.parentNode) {
            alertDiv.remove();
        }
    }, 3000);
}

// Export report function
function exportReport() {
    const reportData = generateReportData();
    const reportHTML = generateReportHTML(reportData);
    
    // Create and download HTML file
    const blob = new Blob([reportHTML], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `academic_progress_report_${new Date().toISOString().split('T')[0]}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showAlert('Report exported successfully!', 'success');
}

// Generate report data
function generateReportData() {
    const blockCredits = {
        compulsory: 0,
        comp_elective_i: 0,
        comp_elective_ii: 0,
        specialisation: 0,
        optional: 0,
        thesis: 0
    };

    const blockSubjects = {
        compulsory: [],
        comp_elective_i: [],
        comp_elective_ii: [],
        specialisation: [],
        optional: [],
        thesis: []
    };

    addedSubjects.forEach(item => {
        blockCredits[item.block] += parseInt(item.subject.credits) || 0;
        blockSubjects[item.block].push(item.subject);
    });

    const totalCompleted = Object.values(blockCredits).reduce((sum, credits) => sum + credits, 0);
    const totalRequired = Object.values(blockRequirements).reduce((sum, credits) => sum + credits, 0);

    return {
        blockCredits,
        blockSubjects,
        totalCompleted,
        totalRequired,
        overallPercentage: Math.min((totalCompleted / totalRequired) * 100, 100)
    };
}

// Generate report HTML
function generateReportHTML(data) {
    const reportDate = new Date().toLocaleDateString();
    
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <title>Academic Progress Report</title>
        <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .header { text-align: center; margin-bottom: 30px; }
            .summary { background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
            .block { margin-bottom: 20px; padding: 15px; border-left: 4px solid #007bff; }
            .block h3 { margin-top: 0; color: #007bff; }
            .progress-bar { background: #e9ecef; height: 20px; border-radius: 10px; overflow: hidden; }
            .progress-fill { background: #007bff; height: 100%; }
            .subject-list { margin-top: 10px; }
            .subject { padding: 5px 0; border-bottom: 1px solid #eee; }
            .credits { font-weight: bold; color: #28a745; }
        </style>
    </head>
    <body>
        <div class="header">
            <h1>Academic Progress Report</h1>
            <h2>Master's Programme in Development Economics</h2>
            <p>Generated on: ${reportDate}</p>
        </div>

        <div class="summary">
            <h3>Overall Progress</h3>
            <div class="progress-bar">
                <div class="progress-fill" style="width: ${data.overallPercentage}%"></div>
            </div>
            <p><strong>${data.totalCompleted} / ${data.totalRequired} credits completed (${Math.round(data.overallPercentage)}%)</strong></p>
        </div>

        ${generateBlockReportHTML(data)}

        <div style="margin-top: 30px; text-align: center; color: #6c757d;">
            <small>Generated by Academic Progress Tracker</small>
        </div>
    </body>
    </html>
    `;
}

// Generate block report HTML
function generateBlockReportHTML(data) {
    const blockNames = {
        compulsory: 'Compulsory Subjects',
        comp_elective_i: 'Compulsory Elective I',
        comp_elective_ii: 'Compulsory Elective II',
        specialisation: 'Specialisation',
        optional: 'Optional Area',
        thesis: 'Master\'s Thesis'
    };

    let html = '';
    
    Object.keys(blockRequirements).forEach(block => {
        const completed = data.blockCredits[block];
        const required = blockRequirements[block];
        const percentage = Math.min((completed / required) * 100, 100);
        const subjects = data.blockSubjects[block];

        html += `
            <div class="block">
                <h3>${blockNames[block]}</h3>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${percentage}%"></div>
                </div>
                <p><span class="credits">${completed} / ${required} credits</span> (${Math.round(percentage)}% complete)</p>
                
                ${subjects.length > 0 ? `
                    <div class="subject-list">
                        <strong>Completed subjects:</strong>
                        ${subjects.map(subject => `
                            <div class="subject">${subject.name} - ${subject.credits} credits</div>
                        `).join('')}
                    </div>
                ` : '<p><em>No subjects completed in this block yet</em></p>'}
            </div>
        `;
    });

    return html;
}